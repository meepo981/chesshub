import { IsUUID } from 'class-validator';

/** Тіло WebSocket-подій joinGame та resign. */
export class GameIdDto {
  @IsUUID()
  gameId!: string;
}
