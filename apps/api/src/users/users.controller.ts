import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { AdminGuard } from "../auth/roles.guard";
import { UsersService } from "./users.service";

@Controller("users")
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get("me")
  getMe(@Req() req: any) {
    return this.usersService.getProfile(req.user.sub ?? req.user.id);
  }

  @Get("leaderboard")
  getLeaderboard(
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.usersService.getLeaderboard(
      Number(page) || 1,
      Number(limit) || 10,
    );
  }

  @Get("admin/games")
  @UseGuards(AdminGuard)
  getAllGamesAdmin(
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.usersService.getAllGamesAdmin(
      Number(page) || 1,
      Number(limit) || 10,
    );
  }

  @Patch("admin/games/:id/cancel")
  @UseGuards(AdminGuard)
  cancelGameAdmin(@Param("id") id: string) {
    return this.usersService.cancelGameAdmin(id);
  }
}