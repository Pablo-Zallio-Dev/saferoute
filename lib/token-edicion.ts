import { createHash, randomBytes } from 'node:crypto';

// Versión codificada del código: es lo único que se guarda en la base de datos.
// SHA-256 basta porque el código es aleatorio (256 bits), no una contraseña.
export function hashTokenEdicion(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

// Crea el código de edición (se entrega una sola vez al navegador) y su hash.
export function crearTokenEdicion(): { token: string; hash: string } {
  const token = randomBytes(32).toString('base64url');
  return { token, hash: hashTokenEdicion(token) };
}