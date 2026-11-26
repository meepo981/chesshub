import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { GameService } from "./game.service";

@WebSocketGateway({
  cors: {
    origin: "*",
  },
})
export class GameGateway {
  @WebSocketServer()
  server!: Server;

  constructor(private readonly gameService: GameService) {}

  @SubscribeMessage("joinGame")
  handleJoinGame(
    @MessageBody() data: { gameId: string },
    @ConnectedSocket() client: Socket,
  ) {
    client.join(data.gameId);
    return { event: "joinedGame", data: { gameId: data.gameId } };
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
  ) {
    const result = await this.gameService.makeMove(data.gameId, {
      from: data.from,
      to: data.to,
      promotion: data.promotion,
    });

    this.server.to(data.gameId).emit("moveMade", result);
    return result;
  }
}