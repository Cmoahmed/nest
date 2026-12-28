import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Cache } from 'cache-manager';
import { MailService } from '../mail/mail.service.js';
import type { UserDocument } from '../users/user.schema.js';
import { UsersRepository } from '../users/users.repository.js';
import { LoginDto, SignupDto } from './auth.dto.js';
import { SecurityService } from './security.service.js';

function profile(user: UserDocument) {
  return { id: user._id.toString(), name: user.name, email: user.email };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly security: SecurityService,
    private readonly jwt: JwtService,
    private readonly mail: MailService,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
  ) {}

  async signup({ name, email, password }: SignupDto) {
    const passwordHash = await this.security.hashPassword(password);
    const user = await this.users.create({ name, email, passwordHash });
    await this.mail.welcome(user.email, user.name);
    return profile(user);
  }

  async login({ email, password }: LoginDto) {
    const user = await this.users.forLogin(email);
    if (!user || !(await this.security.matchesPassword(user.passwordHash, password))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return { accessToken: await this.jwt.signAsync({ sub: user._id.toString() }) };
  }

  async me(id: string, fresh: boolean) {
    const key = 'profile:' + id;
    if (!fresh) {
      const cached = await this.cache.get<ReturnType<typeof profile>>(key);
      if (cached) return cached;
    }
    const user = await this.users.findById(id);
    if (!user) throw new UnauthorizedException();
    const result = profile(user);
    await this.cache.set(key, result);
    return result;
  }

  async rename(id: string, name: string) {
    const user = await this.users.rename(id, name);
    if (!user) throw new UnauthorizedException();
    await this.cache.del('profile:' + id);
    return profile(user);
  }
}
