import crypto from 'crypto';

export const hashPassword = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');
export const comparePassword = (plainText, hashedValue) => hashPassword(plainText) === hashedValue;
