import { Transform } from 'class-transformer';
import { IsEmail, IsString, Length, MaxLength } from 'class-validator';
import { z } from 'zod';
import { hasValidNameLength, normalizeName } from '../users/name.js';
import { MatchesPassword } from './matches-password.js';

export const nameError = 'Name must be 2 to 60 characters';

export class LoginDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsEmail({}, { message: 'Invalid email address' })
  @MaxLength(254, { message: 'Invalid email address' })
  email!: string;

  @IsString()
  @Length(8, 128, { message: 'Password must be 8 to 128 characters' })
  password!: string;
}

export class SignupDto extends LoginDto {
  @Transform(({ value }) => typeof value === 'string' ? normalizeName(value) : value)
  @IsString()
  @Length(2, 60, { message: nameError })
  name!: string;

  @MatchesPassword()
  confirmPassword!: string;
}

export const renameSchema = z.strictObject({
  name: z.string().transform(normalizeName).refine(hasValidNameLength),
});
export type RenameInput = z.infer<typeof renameSchema>;
