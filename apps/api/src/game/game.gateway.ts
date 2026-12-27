import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  WsException,
} from '@nestjs/websockets';
import { UsePipes, ValidationPipe } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { GameService } from './game.service';
import { GameIdDto } from './dto/game-id.dto';
import { MakeMoveWsDto } from './dto/make-move-ws.dto';

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  },
})
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    transform: true,
    exceptionFactory: (errors) =>
      new WsException(
        errors.flatMap((e) => Object.values(e.constraints ?? {})).join('; ') ||
          'Invalid payload',
      ),
  }),
)
export class GameGateway implements OnGatewayConnection {
  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly gameService: GameService,
    private readonly jwtService: JwtService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      // Токен лише в handshake.auth або заголовку: у query він потрапляє в логи.
      const token =
        client.handshake.auth?.token ||
        client.handshake.headers.authorization?.split(' ')[1];

      if (!token) {
        client.disconnect();
        return;
      }

      const payload = await this.jwtService.verifyAsync(token);
      const userId = payload.sub ?? payload.id;

      if (!userId) {
        client.disconnect();
        return;
      }

      client.data.userId = userId;
    } catch {
      client.disconnect();
    }
  }

  /** Повідомляє гравців у кімнаті, що суперник приєднався і партія почалася. */
  notifyGameStarted(gameId: string, game: unknown) {
    this.server.to(gameId).emit('gameStarted', game);
  }

  @SubscribeMessage('joinGame')
  async handleJoinGame(
    @MessageBody() data: GameIdDto,
    @ConnectedSocket() client: Socket,
  ) {
    try {
      if (!client.data.userId) {
        throw new WsException('Unauthorized');
      }

      await this.gameService.assertPlayerInGame(
        data.gameId,
        client.data.userId,
      );
      await client.join(data.gameId);

      return { event: 'joinedGame', data: { gameId: data.gameId } };
    } catch (error: any) {
      throw new WsException(error.message || 'Cannot join game');
    }
  }

  @SubscribeMessage('makeMove')
  async handleMakeMove(
    @MessageBody() data: MakeMoveWsDto,
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const result = await this.gameService.makeMove(
        data.gameId,
        { from: data.from, to: data.to, promotion: data.promotion },
        client.data.userId,
      );

      this.server.to(data.gameId).emit('moveMade', result);
      return result;
    } catch (error: any) {
      throw new WsException(error.message || 'Move failed');
    }
  }

  @SubscribeMessage('resign')
  async handleResign(
    @MessageBody() data: GameIdDto,
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const game = await this.gameService.resign(
        data.gameId,
        client.data.userId,
      );

      this.server.to(data.gameId).emit('gameFinished', game);
      return game;
    } catch (error: any) {
      throw new WsException(error.message || 'Resign failed');
    }
  }
}
