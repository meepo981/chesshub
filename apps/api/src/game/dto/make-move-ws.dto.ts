import { IsUUID } from 'class-validator';
import { MakeMoveDto } from './make-move.dto';

/** Тіло WebSocket-події makeMove: ті самі правила, що й у REST + gameId. */
export class MakeMoveWsDto extends MakeMoveDto {
  @IsUUID()
  gameId!: string;
}
