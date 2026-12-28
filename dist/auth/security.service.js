var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Injectable } from '@nestjs/common';
import { argon2id, hash, verify } from 'argon2';
let SecurityService = class SecurityService {
    hashPassword(password) {
        return hash(password, { type: argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
    }
    matchesPassword(passwordHash, password) {
        return verify(passwordHash, password);
    }
};
SecurityService = __decorate([
    Injectable()
], SecurityService);
export { SecurityService };
