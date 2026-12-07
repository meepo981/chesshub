import { Module } from '@nestjs/common';
import { GameController } from './game.controller';
import { GameService } from './game.service';
import { GameLobbyController } from './game-lobby.controller';
import { GameLobbyService } from './game-lobby.service';
import { GameGateway } from './game.gateway';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [GameLobbyController, GameController],
  providers: [GameService, GameLobbyService, GameGateway],
})
export class GameModule {}
