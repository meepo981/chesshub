import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { GameDto, GameWithPlayersDto } from '../openapi/response.dto';
import { Controller, Get, Post, Param, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { GameLobbyService } from './game-lobby.service';
import { GameService } from './game.service';

@ApiTags('Game')
@ApiBearerAuth()
@Controller('games')
@UseGuards(JwtAuthGuard)
export class GameLobbyController {
  constructor(
    private readonly gameLobbyService: GameLobbyService,
    private readonly gameService: GameService,
  ) {}

  @Post()
  @ApiCreatedResponse({ type: GameWithPlayersDto })
  createGame(@Req() req: any) {
    return this.gameLobbyService.createGame(req.user.sub ?? req.user.id);
  }

  @Get('waiting')
  @ApiOkResponse({ type: [GameWithPlayersDto] })
  getWaitingGames() {
    return this.gameLobbyService.getWaitingGames();
  }

  @Post(':id/join')
  @ApiCreatedResponse({ type: GameWithPlayersDto })
  joinGame(@Param('id') id: string, @Req() req: any) {
    return this.gameLobbyService.joinGame(id, req.user.sub ?? req.user.id);
  }

  @Post(':id/resign')
  @ApiCreatedResponse({ type: GameDto })
  resignGame(@Param('id') id: string, @Req() req: any) {
    return this.gameService.resign(id, req.user.sub ?? req.user.id);
  }
}
