
import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
  Req,
  ForbiddenException,
} from "@nestjs/common";

import { GameService } from "./game.service";
import { MakeMoveDto } from "./dto/make-move.dto";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

interface AuthenticatedRequest {
  user: {
    sub?: string;
    id?: string;
  };
}

@Controller("games")
@UseGuards(JwtAuthGuard)
export class GameController {
  constructor(private readonly gameService: GameService) {}

  @Get(":id")
  getGame(
    @Param("id") id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user.sub ?? req.user.id;

    if (!userId) {
      throw new ForbiddenException("User ID not found in token");
    }

    return this.gameService.getGame(id, userId);
  }

  @Post(":id/moves")
  makeMove(
    @Param("id") id: string,
    @Body() dto: MakeMoveDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user.sub ?? req.user.id;

    if (!userId) {
      throw new ForbiddenException("User ID not found in token");
    }

    return this.gameService.makeMove(id, dto, userId);
  }
}
