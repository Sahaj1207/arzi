// Password hashing with Node's built-in scrypt (no native dependency).
// Each password gets its own random salt; comparison is constant-time.
import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';

const KEY_LEN = 64;

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(String(password), salt, KEY_LEN).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password, salt, hash) {
  if (!salt || !hash) return false; // accounts without a password (system) never sign in
  const given = scryptSync(String(password ?? ''), salt, KEY_LEN);
  const stored = Buffer.from(hash, 'hex');
  return stored.length === given.length && timingSafeEqual(given, stored);
}

// A fixed salt/hash to verify against when the number is unknown, so a wrong
// number takes as long as a wrong password (the number alone reveals nothing).
const DUMMY = hashPassword(randomBytes(16).toString('hex'));
export const burnTime = (password) => verifyPassword(password, DUMMY.salt, DUMMY.hash);
