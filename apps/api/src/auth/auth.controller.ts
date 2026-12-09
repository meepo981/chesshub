import { ApiCreatedResponse, ApiTags } from "@nestjs/swagger";
import { AccessTokenDto } from "../openapi/response.dto";

import {
  Body,
  Controller,
  Post,
} from "@nestjs/common";
import { AuthService } from "./auth.service";
import { RegisterDto } from "./dto/register.dto";
import { LoginDto } from "./dto/login.dto";

@ApiTags("Auth")
@Controller("auth")
export class AuthController {
  constructor(
    private readonly authService: AuthService,
  ) {}

  @Post("register")
  @ApiCreatedResponse({ type: AccessTokenDto })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post("login")
  @ApiCreatedResponse({ type: AccessTokenDto })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }
}
