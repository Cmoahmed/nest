var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Transform } from 'class-transformer';
import { IsEmail, IsString, Length, MaxLength } from 'class-validator';
import { z } from 'zod';
import { hasValidNameLength, normalizeName } from '../users/name.js';
import { MatchesPassword } from './matches-password.js';
export const nameError = 'Name must be 2 to 60 characters';
export class LoginDto {
    email;
    password;
}
__decorate([
    Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value),
    IsEmail({}, { message: 'Invalid email address' }),
    MaxLength(254, { message: 'Invalid email address' }),
    __metadata("design:type", String)
], LoginDto.prototype, "email", void 0);
__decorate([
    IsString(),
    Length(8, 128, { message: 'Password must be 8 to 128 characters' }),
    __metadata("design:type", String)
], LoginDto.prototype, "password", void 0);
export class SignupDto extends LoginDto {
    name;
    confirmPassword;
}
__decorate([
    Transform(({ value }) => typeof value === 'string' ? normalizeName(value) : value),
    IsString(),
    Length(2, 60, { message: nameError }),
    __metadata("design:type", String)
], SignupDto.prototype, "name", void 0);
__decorate([
    MatchesPassword(),
    __metadata("design:type", String)
], SignupDto.prototype, "confirmPassword", void 0);
export const renameSchema = z.strictObject({
    name: z.string().transform(normalizeName).refine(hasValidNameLength),
});
