import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { GameDetailDto, GameWithPlayersDto } from '../openapi/response.dto';
import { Controller, Get, Post, Param, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { GameLobbyService } from './game-lobby.service';
import { GameService } from './game.service';
import { GameGateway } from './game.gateway';

@ApiTags('Game')
@ApiBearerAuth()
@Controller('games')
@UseGuards(JwtAuthGuard)
export class GameLobbyController {
  constructor(
    private readonly gameLobbyService: GameLobbyService,
    private readonly gameService: GameService,
    private readonly gameGateway: GameGateway,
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
  async joinGame(@Param('id') id: string, @Req() req: any) {
    const game = await this.gameLobbyService.joinGame(
      id,
      req.user.sub ?? req.user.id,
    );
    this.gameGateway.notifyGameStarted(id, game);
    return game;
  }

  @Post(':id/resign')
  @ApiCreatedResponse({ type: GameDetailDto })
  resignGame(@Param('id') id: string, @Req() req: any) {
    return this.gameService.resign(id, req.user.sub ?? req.user.id);
  }
}
