import {
  Validate, ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface,
} from 'class-validator';

@ValidatorConstraint({ name: 'matchesPassword' })
export class MatchesPasswordConstraint implements ValidatorConstraintInterface {
  validate(value: unknown, args: ValidationArguments) {
    const input = args.object as { password?: unknown };
    return typeof value === 'string' && value === input.password;
  }

  defaultMessage() {
    return 'Passwords do not match';
  }
}

export function MatchesPassword() {
  return Validate(MatchesPasswordConstraint);
}
