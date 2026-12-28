import { Injectable } from '@nestjs/common';
import { argon2id, hash, verify } from 'argon2';

@Injectable()
export class SecurityService {
  hashPassword(password: string) {
    return hash(password, { type: argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
  }

  matchesPassword(passwordHash: string, password: string) {
    return verify(passwordHash, password);
  }
}
