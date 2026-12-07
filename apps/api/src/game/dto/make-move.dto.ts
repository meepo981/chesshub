import { IsOptional, IsString, Matches } from 'class-validator';

export class MakeMoveDto {
  @IsString()
  @Matches(/^[a-h][1-8]$/)
  from!: string;

  @IsString()
  @Matches(/^[a-h][1-8]$/)
  to!: string;

  @IsOptional()
  @IsString()
  @Matches(/^[qrbnQRBN]$/)
  promotion?: string;
}
