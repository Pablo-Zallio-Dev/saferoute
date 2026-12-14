import { createHmac } from 'node:crypto';

function obtenerSal(): string {
  const sal = process.env.HUELLA_SAL;
  if (!sal) {
    throw new Error('Falta la variable de entorno HUELLA_SAL (revisa .env.local)');
  }
  return sal;
}

// Huella = HMAC-SHA256(IP, sal). No se puede deshacer para recuperar la IP.
export function calcularHuella(ip: string): string {
  return createHmac('sha256', obtenerSal()).update(ip).digest('hex');
}

export function obtenerIp(request: Request): string {
  const reenviada = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (reenviada) return reenviada;

  const real = request.headers.get('x-real-ip')?.trim();
  if (real) return real;

  return 'desconocida';
}