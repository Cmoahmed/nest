import { length as isLength } from 'class-validator';

export function normalizeName(name: string) {
  return name.trim().replace(/\s+/g, ' ');
}

export function hasValidNameLength(name: string) {
  return isLength(name, 2, 60);
}
