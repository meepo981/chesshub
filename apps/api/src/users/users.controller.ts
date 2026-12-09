import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import {
  AdminGamesPageDto,
  GameDto,
  LeaderboardPageDto,
  ProfileDto,
} from '../openapi/response.dto';
import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminGuard } from '../auth/roles.guard';
import { UsersService } from './users.service';
import { PaginationQueryDto } from '../common/pagination-query.dto';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOkResponse({ type: ProfileDto })
  getMe(@Req() req: any) {
    return this.usersService.getProfile(req.user.sub ?? req.user.id);
  }

  @Get('leaderboard')
  @ApiOkResponse({ type: LeaderboardPageDto })
  getLeaderboard(@Query() query: PaginationQueryDto) {
    return this.usersService.getLeaderboard(query.page, query.limit);
  }

  @Get('admin/games')
  @ApiOkResponse({ type: AdminGamesPageDto })
  @UseGuards(AdminGuard)
  getAllGamesAdmin(@Query() query: PaginationQueryDto) {
    return this.usersService.getAllGamesAdmin(query.page, query.limit);
  }

  @Patch('admin/games/:id/cancel')
  @ApiOkResponse({ type: GameDto })
  @UseGuards(AdminGuard)
  cancelGameAdmin(@Param('id') id: string) {
    return this.usersService.cancelGameAdmin(id);
  }
}
