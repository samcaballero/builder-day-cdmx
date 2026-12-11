export const STROKES = 'lienzo-trazos' // solo la pantalla grande se suscribe
export const ROOM = 'lienzo-sala' // Presence: quién está pintando ahora

export type Seg = { n: 0 | 1; p: number[] } // n=1 trazo nuevo; p = x,y,x,y… en 0..1000
export type StrokeMsg = { id: string; c: string; s: Seg[] }

export function hslHex(h: number, s: number, l: number): string {
  s /= 100
  l /= 100
  const k = (n: number) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  const to = (x: number) => Math.round(x * 255).toString(16).padStart(2, '0')
  return `#${to(f(0))}${to(f(8))}${to(f(4))}`
}

export function hexRgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`
}

export const isHex = (c: unknown): c is string => typeof c === 'string' && /^#[0-9a-f]{6}$/.test(c)
