import { length as isLength } from 'class-validator';
export function normalizeName(name) {
    return name.trim().replace(/\s+/g, ' ');
}
export function hasValidNameLength(name) {
    return isLength(name, 2, 60);
}
