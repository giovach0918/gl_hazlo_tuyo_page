import { describe, it, expect } from 'vitest';
import { formatCurrency } from '../utils/formatCurrency';
import { cn } from '../utils/cn';
import { decodeJwtPayload, getJwtExpirationMs, isJwtExpired } from '../utils/jwt';

function buildFakeJwt(payloadObj) {
  const encode = (obj) =>
    btoa(JSON.stringify(obj))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payloadObj)}.firma_simulada`;
}

describe('Módulo Utils Frontend (formatCurrency, cn, jwt)', () => {
  it('formatCurrency formatea números a COP y protege valores no numéricos', () => {
    const formatted = formatCurrency(89900);
    expect(formatted).toMatch(/^\$89[.,]900$/);
    expect(formatCurrency(0)).toBe('$0');
    expect(formatCurrency(null)).toBe('$0');
    expect(formatCurrency('89900')).toBe('$0');
  });

  it('cn combina strings, arreglos y objetos condicionales ignorando falsy', () => {
    const result = cn(
      'px-4 py-2',
      ['rounded-xl', false && 'hidden'],
      { 'bg-marca-primario': true, 'opacity-50': false },
      null,
      undefined
    );
    expect(result).toBe('px-4 py-2 rounded-xl bg-marca-primario');
  });

  it('decodeJwtPayload, getJwtExpirationMs e isJwtExpired detectan tokens vigentes y expirados', () => {
    const futureExpSec = Math.floor(Date.now() / 1000) + 3600;
    const validToken = buildFakeJwt({ id_cliente: 11, rol: 'cliente', exp: futureExpSec });

    const payload = decodeJwtPayload(validToken);
    expect(payload).toMatchObject({ id_cliente: 11, rol: 'cliente', exp: futureExpSec });
    expect(getJwtExpirationMs(validToken)).toBe(futureExpSec * 1000);
    expect(isJwtExpired(validToken)).toBe(false);

    const pastExpSec = Math.floor(Date.now() / 1000) - 60;
    const expiredToken = buildFakeJwt({ id_cliente: 11, rol: 'cliente', exp: pastExpSec });
    expect(isJwtExpired(expiredToken)).toBe(true);

    // Tokens malformados no lanzan excepción
    expect(decodeJwtPayload('no-es-un-jwt')).toBeNull();
    expect(getJwtExpirationMs('invalido')).toBeNull();
    expect(isJwtExpired('invalido')).toBe(false);
  });
});
