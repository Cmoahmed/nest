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
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { MailService } from '../mail/mail.service.js';
import { UsersRepository } from '../users/users.repository.js';
import { SecurityService } from './security.service.js';
function profile(user) {
    return { id: user._id.toString(), name: user.name, email: user.email };
}
let AuthService = class AuthService {
    users;
    security;
    jwt;
    mail;
    cache;
    constructor(users, security, jwt, mail, cache) {
        this.users = users;
        this.security = security;
        this.jwt = jwt;
        this.mail = mail;
        this.cache = cache;
    }
    async signup({ name, email, password }) {
        const passwordHash = await this.security.hashPassword(password);
        const user = await this.users.create({ name, email, passwordHash });
        await this.mail.welcome(user.email, user.name);
        return profile(user);
    }
    async login({ email, password }) {
        const user = await this.users.forLogin(email);
        if (!user || !(await this.security.matchesPassword(user.passwordHash, password))) {
            throw new UnauthorizedException('Invalid email or password');
        }
        return { accessToken: await this.jwt.signAsync({ sub: user._id.toString() }) };
    }
    async me(id, fresh) {
        const key = 'profile:' + id;
        if (!fresh) {
            const cached = await this.cache.get(key);
            if (cached)
                return cached;
        }
        const user = await this.users.findById(id);
        if (!user)
            throw new UnauthorizedException();
        const result = profile(user);
        await this.cache.set(key, result);
        return result;
    }
    async rename(id, name) {
        const user = await this.users.rename(id, name);
        if (!user)
            throw new UnauthorizedException();
        await this.cache.del('profile:' + id);
        return profile(user);
    }
};
AuthService = __decorate([
    Injectable(),
    __param(4, Inject(CACHE_MANAGER)),
    __metadata("design:paramtypes", [UsersRepository,
        SecurityService,
        JwtService,
        MailService, Object])
], AuthService);
export { AuthService };
