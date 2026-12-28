var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Validate, ValidatorConstraint, } from 'class-validator';
let MatchesPasswordConstraint = class MatchesPasswordConstraint {
    validate(value, args) {
        const input = args.object;
        return typeof value === 'string' && value === input.password;
    }
    defaultMessage() {
        return 'Passwords do not match';
    }
};
MatchesPasswordConstraint = __decorate([
    ValidatorConstraint({ name: 'matchesPassword' })
], MatchesPasswordConstraint);
export { MatchesPasswordConstraint };
export function MatchesPassword() {
    return Validate(MatchesPasswordConstraint);
}
