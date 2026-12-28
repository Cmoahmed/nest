var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { BadRequestException, Body, Controller, DefaultValuePipe, Get, HttpCode, ParseBoolPipe, Patch, Post, Query, StandardSchemaValidationPipe, UseGuards, UsePipes, ValidationPipe, } from '@nestjs/common';
import { LoginDto, nameError, renameSchema, SignupDto } from './auth.dto.js';
import { AuthGuard, CurrentUserId } from './auth.guard.js';
import { AuthService } from './auth.service.js';
const validateDto = new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
    validationError: { target: false, value: false },
    exceptionFactory: ([error]) => {
        const rules = error.constraints ?? {};
        if (rules.whitelistValidation)
            return new BadRequestException('Unexpected field');
        return new BadRequestException(Object.values(rules)[0] ?? 'Invalid request');
    },
});
const validateRename = new StandardSchemaValidationPipe({
    exceptionFactory: ([issue]) => new BadRequestException(issue.path?.[0] === 'name' ? nameError : 'Only name is allowed'),
});
const parseFresh = new ParseBoolPipe({
    exceptionFactory: () => new BadRequestException('fresh must be true or false'),
});
let AuthController = class AuthController {
    auth;
    constructor(auth) {
        this.auth = auth;
    }
    signup(input) {
        return this.auth.signup(input);
    }
    login(input) {
        return this.auth.login(input);
    }
    me(id, fresh) {
        return this.auth.me(id, fresh);
    }
    rename(id, input) {
        return this.auth.rename(id, input.name);
    }
};
__decorate([
    Post('signup'),
    __param(0, Body(validateDto)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [SignupDto]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "signup", null);
__decorate([
    Post('login'),
    HttpCode(200),
    __param(0, Body(validateDto)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [LoginDto]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "login", null);
__decorate([
    Get('me'),
    UseGuards(AuthGuard),
    __param(0, CurrentUserId()),
    __param(1, Query('fresh', new DefaultValuePipe(false), parseFresh)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Boolean]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "me", null);
__decorate([
    Patch('me'),
    UseGuards(AuthGuard),
    UsePipes(validateRename),
    __param(0, CurrentUserId()),
    __param(1, Body({ schema: renameSchema })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "rename", null);
AuthController = __decorate([
    Controller('auth'),
    __metadata("design:paramtypes", [AuthService])
], AuthController);
export { AuthController };
