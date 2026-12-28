var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { createParamDecorator, Injectable, UnauthorizedException, } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
let AuthGuard = class AuthGuard {
    jwt;
    constructor(jwt) {
        this.jwt = jwt;
    }
    async canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const token = /^Bearer (\S+)$/i.exec(request.headers.authorization ?? '')?.[1];
        if (!token)
            throw new UnauthorizedException('Missing bearer token');
        try {
            const payload = await this.jwt.verifyAsync(token, { algorithms: ['HS256'] });
            if (typeof payload.exp !== 'number' ||
                typeof payload.sub !== 'string' || !/^[a-f0-9]{24}$/.test(payload.sub)) {
                throw new UnauthorizedException();
            }
            request.userId = payload.sub;
            return true;
        }
        catch {
            throw new UnauthorizedException('Invalid or expired token');
        }
    }
};
AuthGuard = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [JwtService])
], AuthGuard);
export { AuthGuard };
export const CurrentUserId = createParamDecorator((_data, context) => context.switchToHttp().getRequest().userId);
