import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Класи лише описують відповіді для OpenAPI; логіки в них немає. */

export class UserBriefDto {
  id!: string;
  username!: string;
  rating!: number;
}

export class GamePlayerDto {
  id!: string;
  userId!: string;
  gameId!: string;
  @ApiProperty({ enum: ['WHITE', 'BLACK'] })
  color!: string;
  user!: UserBriefDto;
}

export class MoveDto {
  id!: string;
  gameId!: string;
  moveNumber!: number;
  fromSquare!: string;
  toSquare!: string;
  @ApiProperty({ description: 'Алгебраїчний запис ходу', example: 'e4' })
  san!: string;
  fenAfter!: string;
  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;
}

export class GameDto {
  id!: string;
  @ApiProperty({ enum: ['WAITING', 'ACTIVE', 'FINISHED', 'CANCELLED'] })
  status!: string;
  @ApiPropertyOptional({
    enum: ['WHITE_WIN', 'BLACK_WIN', 'DRAW'],
    nullable: true,
  })
  result?: string | null;
  @ApiProperty({ description: 'FEN поточної позиції' })
  fen!: string;
  @ApiProperty({ description: 'Версія для оптимістичного блокування' })
  version!: number;
  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;
  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  startedAt?: string | null;
  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  finishedAt?: string | null;
}

/** Партія з гравцями (лобі, адмін-список, приєднання). */
export class GameWithPlayersDto extends GameDto {
  players!: GamePlayerDto[];
}

/** Повна партія з ходами (GET /games/{id}). */
export class GameDetailDto extends GameWithPlayersDto {
  moves!: MoveDto[];
}

export class MakeMoveResultDto {
  move!: MoveDto;
  game!: GameDto;
  fen!: string;
  isGameOver!: boolean;
}

export class AccessTokenDto {
  accessToken!: string;
}

export class RatingHistoryDto {
  id!: string;
  gameId!: string;
  oldRating!: number;
  newRating!: number;
  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;
}

export class ProfileGameDto {
  id!: string;
  color!: string;
  game!: GameWithPlayersDto;
}

export class ProfileDto {
  id!: string;
  username!: string;
  email!: string;
  @ApiProperty({ enum: ['PLAYER', 'ADMIN'] })
  role!: string;
  rating!: number;
  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;
  ratingHistory!: RatingHistoryDto[];
  games!: ProfileGameDto[];
}

export class LeaderboardItemDto {
  id!: string;
  username!: string;
  rating!: number;
  @ApiProperty({ enum: ['PLAYER', 'ADMIN'] })
  role!: string;
  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;
}

export class LeaderboardPageDto {
  items!: LeaderboardItemDto[];
  total!: number;
  page!: number;
  totalPages!: number;
}

export class AdminGamesPageDto {
  items!: GameWithPlayersDto[];
  total!: number;
  page!: number;
  totalPages!: number;
}
