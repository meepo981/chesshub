
import { IsString, Length, Matches } from "class-validator";

export class MakeMoveDto {
  @IsString()
  @Matches(/^[a-h][1-8]$/)
  from: string;

  @IsString()
  @Matches(/^[a-h][1-8]$/)
  to: string;

  @IsString()
  @Length(4, 5)
  @Matches(/^[qrbnQRBN]$/)
  promotion?: string;
}
