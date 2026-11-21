import { randomInt } from 'node:crypto';
import { env } from '../../config/env';

const alphabet = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

export function generateBatchCode(): string {
  const characters = Array.from({ length: 10 }, () => alphabet[randomInt(alphabet.length)]);
  return `CS-${characters.slice(0, 5).join('')}-${characters.slice(5).join('')}`;
}

export function batchPublicUrl(code: string): string {
  return `${env.PUBLIC_BASE_URL.replace(/\/+$/, '')}/lo/${code}`;
}
