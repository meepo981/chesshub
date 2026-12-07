
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  WsException,
} from "@nestjs/websockets";

import { Server, Socket } from "socket.io";
import { JwtService } from "@nestjs/jwt";
import { GameService } from "./game.service";

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  },
})
export class GameGateway implements OnGatewayConnection {
  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly gameService: GameService,
    private readonly jwtService: JwtService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token =
        client.handshake.auth?.token ||
        client.handshake.headers.authorization?.split(" ")[1] ||
        (client.handshake.query?.token as string);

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

  @SubscribeMessage("joinGame")
  async handleJoinGame(
    @MessageBody() data: { gameId: string },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      if (!client.data.userId || !data?.gameId) {
        throw new WsException("Invalid user or game");
      }

      await this.gameService.assertPlayerInGame(
        data.gameId,
        client.data.userId,
      );

      await client.join(data.gameId);

      return {
        event: "joinedGame",
        data: { gameId: data.gameId },
      };
    } catch (error: any) {
      throw new WsException(error.message || "Cannot join game");
    }
  }

  @SubscribeMessage("makeMove")
  async handleMakeMove(
    @MessageBody()
    data: {
      gameId: string;
      from: string;
      to: string;
      promotion?: string;
    },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const result = await this.gameService.makeMove(
        data.gameId,
        {
          from: data.from,
          to: data.to,
          promotion: data.promotion,
        },
        client.data.userId,
      );

      this.server.to(data.gameId).emit("moveMade", result);

      return result;
    } catch (error: any) {
      throw new WsException(error.message || "Move failed");
    }
  }

  @SubscribeMessage("resign")
  async handleResign(
    @MessageBody() data: { gameId: string },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const game = await this.gameService.resign(
        data.gameId,
        client.data.userId,
      );

      this.server.to(data.gameId).emit("gameFinished", game);

      return game;
    } catch (error: any) {
      throw new WsException(error.message || "Resign failed");
    }
  }
}
