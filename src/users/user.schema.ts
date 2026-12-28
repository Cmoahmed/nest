import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';
import { hasValidNameLength, normalizeName } from './name.js';

@Schema({ timestamps: true, collection: 'users' })
export class User {
  @Prop({ required: true, validate: hasValidNameLength })
  name!: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email!: string;

  @Prop({ required: true, select: false })
  passwordHash!: string;
}

export type UserDocument = HydratedDocument<User>;
export const UserSchema = SchemaFactory.createForClass(User);

UserSchema.pre('validate', function () {
  if (typeof this.name === 'string') this.name = normalizeName(this.name);
});
