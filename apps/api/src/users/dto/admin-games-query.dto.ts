import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/pagination-query.dto';

export const GAME_STATUSES = [
  'WAITING',
  'ACTIVE',
  'FINISHED',
  'CANCELLED',
] as const;
export type GameStatusFilter = (typeof GAME_STATUSES)[number];

export class AdminGamesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: GAME_STATUSES,
    description: 'Фільтр за статусом',
  })
  @IsOptional()
  @IsIn(GAME_STATUSES)
  status?: GameStatusFilter;
}
