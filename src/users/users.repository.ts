import { ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { User } from './user.schema.js';

@Injectable()
export class UsersRepository {
  constructor(@InjectModel(User.name) private readonly users: Model<User>) {}

  async create(user: User) {
    try {
      return await this.users.create(user);
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 11000) {
        throw new ConflictException('Email already registered');
      }
      throw error;
    }
  }

  forLogin(email: string) {
    return this.users.findOne({ email }).select('+passwordHash').exec();
  }

  findById(id: string) {
    return this.users.findById(id).exec();
  }

  async rename(id: string, name: string) {
    const user = await this.findById(id);
    if (!user) return null;
    user.name = name;
    return user.save();
  }
}
