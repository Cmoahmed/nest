import {
  BadRequestException, Body, Controller, DefaultValuePipe, Get, HttpCode, ParseBoolPipe, Patch, Post,
  Query, StandardSchemaValidationPipe, UseGuards, UsePipes, ValidationPipe,
} from '@nestjs/common';
import { LoginDto, nameError, renameSchema, SignupDto, type RenameInput } from './auth.dto.js';
import { AuthGuard, CurrentUserId } from './auth.guard.js';
import { AuthService } from './auth.service.js';

const validateDto = new ValidationPipe({
  transform: true,
  whitelist: true,
  forbidNonWhitelisted: true,
  validationError: { target: false, value: false },
  exceptionFactory: ([error]) => {
    const rules = error.constraints ?? {};
    if (rules.whitelistValidation) return new BadRequestException('Unexpected field');
    return new BadRequestException(Object.values(rules)[0] ?? 'Invalid request');
  },
});

const validateRename = new StandardSchemaValidationPipe({
  exceptionFactory: ([issue]) => new BadRequestException(
    issue.path?.[0] === 'name' ? nameError : 'Only name is allowed',
  ),
});

const parseFresh = new ParseBoolPipe({
  exceptionFactory: () => new BadRequestException('fresh must be true or false'),
});

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('signup')
  signup(@Body(validateDto) input: SignupDto) {
    return this.auth.signup(input);
  }

  @Post('login')
  @HttpCode(200)
  login(@Body(validateDto) input: LoginDto) {
    return this.auth.login(input);
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(
    @CurrentUserId() id: string,
    @Query('fresh', new DefaultValuePipe(false), parseFresh) fresh: boolean,
  ) {
    return this.auth.me(id, fresh);
  }

  @Patch('me')
  @UseGuards(AuthGuard)
  @UsePipes(validateRename)
  rename(@CurrentUserId() id: string, @Body({ schema: renameSchema }) input: RenameInput) {
    return this.auth.rename(id, input.name);
  }
}
