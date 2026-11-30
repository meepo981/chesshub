
import {
  Controller,
  Get,
  Post,
  Param,
  Body,
} from "@nestjs/common";

import { GameService } from "./game.service";
import { MakeMoveDto } from "./dto/make-move.dto";

@Controller("games")
export class GameController {
  constructor(private readonly gameService: GameService) {}

  @Get(":id")
  getGame(@Param("id") id: string) {
    return this.gameService.getGame(id);
  }

  @Post(":id/moves")
  makeMove(
    @Param("id") id: string,
    @Body() dto: MakeMoveDto,
  ) {
    return this.gameService.makeMove(id, dto);
  }
}
