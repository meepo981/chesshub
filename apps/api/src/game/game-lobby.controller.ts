import {
  Controller,
  Get,
  Post,
  Param,
  Req,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { GameLobbyService } from "./game-lobby.service";
import { GameService } from "./game.service";

@Controller("games")
@UseGuards(JwtAuthGuard)
export class GameLobbyController {
  constructor(
    private readonly gameLobbyService: GameLobbyService,
    private readonly gameService: GameService,
  ) {}

  @Post()
  createGame(@Req() req: any) {
    return this.gameLobbyService.createGame(req.user.sub ?? req.user.id);
  }

  @Get("waiting")
  getWaitingGames() {
    return this.gameLobbyService.getWaitingGames();
  }

  @Post(":id/join")
  joinGame(@Param("id") id: string, @Req() req: any) {
    return this.gameLobbyService.joinGame(id, req.user.sub ?? req.user.id);
  }

  @Post(":id/resign")
  resignGame(@Param("id") id: string, @Req() req: any) {
    return this.gameService.resign(id, req.user.sub ?? req.user.id);
  }
}