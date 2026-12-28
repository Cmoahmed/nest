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
import { ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { User } from './user.schema.js';
let UsersRepository = class UsersRepository {
    users;
    constructor(users) {
        this.users = users;
    }
    async create(user) {
        try {
            return await this.users.create(user);
        }
        catch (error) {
            if (error instanceof Error && 'code' in error && error.code === 11000) {
                throw new ConflictException('Email already registered');
            }
            throw error;
        }
    }
    forLogin(email) {
        return this.users.findOne({ email }).select('+passwordHash').exec();
    }
    findById(id) {
        return this.users.findById(id).exec();
    }
    async rename(id, name) {
        const user = await this.findById(id);
        if (!user)
            return null;
        user.name = name;
        return user.save();
    }
};
UsersRepository = __decorate([
    Injectable(),
    __param(0, InjectModel(User.name)),
    __metadata("design:paramtypes", [Function])
], UsersRepository);
export { UsersRepository };
