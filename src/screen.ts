import './style.css'
import QRCode from 'qrcode'
import { supabase } from './supabase'
import { STROKES, ROOM, type StrokeMsg, hslHex, hexRgb, isHex } from './shared'

// ---------- QR hacia /join ----------
const joinUrl = `${location.origin}/join`
QRCode.toCanvas(document.getElementById('qr') as HTMLCanvasElement, joinUrl, {
  width: 560, margin: 1, color: { dark: '#0b0b12', light: '#ffffff' },
})
document.getElementById('joinUrl')!.textContent = joinUrl.replace(/^https?:\/\//, '')

// ---------- Lienzo ----------
const cv = document.getElementById('art') as HTMLCanvasElement
const ctx = cv.getContext('2d')!
let W = 0, H = 0, dpr = 1
function resize() {
  dpr = Math.min(devicePixelRatio || 1, 1.5)
  W = cv.width = Math.round(innerWidth * dpr)
  H = cv.height = Math.round(innerHeight * dpr)
  ctx.fillStyle = '#0b0b12'
  ctx.fillRect(0, 0, W, H)
}
addEventListener('resize', resize)
resize()

type P = { x: number; y: number; vx: number; vy: number; life: number }
type Pool = { rgb: string; ps: P[] }
type Brush = { c: string; last: [number, number] | null; q: [number, number, number][]; seen: number }

const pools = new Map<string, Pool>()
const pool = (c: string) => {
  let p = pools.get(c)
  if (!p) { p = { rgb: hexRgb(c), ps: [] }; pools.set(c, p) }
  return p
}
const MAXP = 3500
let total = 0
let t = 0
const field = (x: number, y: number) => Math.sin((x / W) * 5 + t) * 2 + Math.cos((y / H) * 4 - t * 1.3) * 2

function paint(b: Brush, x: number, y: number, fresh: boolean) {
  const px = x * W, py = y * H
  if (fresh || !b.last) { b.last = [px, py]; return }
  const [lx, ly] = b.last
  const dx = px - lx, dy = py - ly, d = Math.hypot(dx, dy)
  b.last = [px, py]
  if (d > 0.4 * Math.max(W, H) || d < 0.5) return
  const pl = pool(b.c)
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(lx, ly)
  ctx.lineTo(px, py)
  ctx.strokeStyle = `rgba(${pl.rgb},0.10)`
  ctx.lineWidth = 28 * dpr
  ctx.stroke()
  ctx.strokeStyle = `rgba(${pl.rgb},0.85)`
  ctx.lineWidth = 5 * dpr
  ctx.stroke()
  const n = Math.min(8, (1 + d / (6 * dpr)) | 0)
  const base = Math.atan2(dy, dx)
  for (let i = 0; i < n && total < MAXP; i++) {
    const k = Math.random()
    const s = (0.6 + Math.random() * 1.8) * dpr
    const a = base + (Math.random() < 0.5 ? 1 : -1) * Math.PI / 2 + (Math.random() - 0.5)
    pl.ps.push({ x: lx + dx * k, y: ly + dy * k, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 60 + Math.random() * 140 })
    total++
  }
}

function stepParticles() {
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineWidth = 1.6 * dpr
  total = 0
  for (const pl of pools.values()) {
    const ps = pl.ps
    if (!ps.length) continue
    ctx.strokeStyle = `rgba(${pl.rgb},0.5)`
    ctx.beginPath()
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i]
      const a = field(p.x, p.y)
      p.vx = p.vx * 0.94 + Math.cos(a) * 0.35 * dpr
      p.vy = p.vy * 0.94 + Math.sin(a) * 0.35 * dpr
      const nx = p.x + p.vx, ny = p.y + p.vy
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(nx, ny)
      p.x = nx
      p.y = ny
      if (--p.life <= 0 || nx < 0 || ny < 0 || nx > W || ny > H) { ps[i] = ps[ps.length - 1]; ps.pop() }
    }
    ctx.stroke()
    total += ps.length
  }
}

// Corriente de fondo (verde Supabase): el lienzo nunca está quieto
const ambient = Array.from({ length: 260 }, () => ({ x: Math.random(), y: Math.random() }))
function stepAmbient() {
  ctx.globalCompositeOperation = 'lighter'
  ctx.strokeStyle = 'rgba(62,207,142,0.16)'
  ctx.lineWidth = 1.2 * dpr
  ctx.beginPath()
  for (const p of ambient) {
    const x = p.x * W, y = p.y * H
    const a = field(x, y)
    const nx = x + Math.cos(a) * 2.2 * dpr, ny = y + Math.sin(a) * 2.2 * dpr
    ctx.moveTo(x, y)
    ctx.lineTo(nx, ny)
    p.x = nx / W
    p.y = ny / H
    if (p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1) { p.x = Math.random(); p.y = Math.random() }
  }
  ctx.stroke()
}

// ---------- Pinceles fantasma (modo demo) ----------
const ghosts = Array.from({ length: 5 }, (_, i) => ({
  b: { c: hslHex((i * 72 + 15) % 360, 95, 60), last: null, q: [], seen: 0 } as Brush,
  a: 0.35 + Math.random() * 0.4, bb: 0.3 + Math.random() * 0.4, p: Math.random() * 6, r: Math.random() * 6, on: false,
}))
let lastReal = -1e9
function stepGhosts(now: number) {
  const active = now - lastReal < 8000 ? 1 : ghosts.length
  const T = now / 1000
  ghosts.forEach((g, i) => {
    const want = i < active && Math.sin(T * 0.7 + g.p * 3) > -0.55
    if (!want) { g.on = false; return }
    const x = 0.5 + 0.38 * Math.sin(T * g.a + g.p) * Math.cos(T * g.bb * 0.6 + g.r) + 0.04 * Math.sin(T * 3.1 + g.r)
    const y = 0.48 + 0.34 * Math.sin(T * g.bb + g.r) + 0.05 * Math.cos(T * 2.7 + g.p)
    paint(g.b, x, y, !g.on)
    g.on = true
  })
}

// ---------- Pinceles reales vía Supabase Realtime Broadcast ----------
const brushes = new Map<string, Brush>()
function stepReal() {
  for (const b of brushes.values()) {
    if (!b.q.length) continue
    const k = Math.max(1, Math.ceil(b.q.length / 8))
    for (let i = 0; i < k && b.q.length; i++) {
      const [x, y, f] = b.q.shift()!
      paint(b, x, y, f === 1)
    }
  }
}
supabase
  .channel(STROKES)
  .on('broadcast', { event: 's' }, ({ payload }) => {
    const m = payload as StrokeMsg
    if (!m || typeof m.id !== 'string' || !isHex(m.c) || !Array.isArray(m.s)) return
    let b = brushes.get(m.id)
    if (!b) { b = { c: m.c, last: null, q: [], seen: 0 }; brushes.set(m.id, b) }
    b.seen = lastReal = performance.now()
    for (const s of m.s.slice(0, 20)) {
      if (!s || !Array.isArray(s.p)) continue
      for (let i = 0; i + 1 < s.p.length && i < 400; i += 2) {
        const x = Number(s.p[i]) / 1000, y = Number(s.p[i + 1]) / 1000
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue
        b.q.push([x, y, i === 0 && s.n === 1 ? 1 : 0])
      }
    }
    if (b.q.length > 600) b.q.splice(0, b.q.length - 600)
  })
  .subscribe()

// ---------- Presence + Database: contadores ----------
const liveEl = document.getElementById('live')!
const totalEl = document.getElementById('total')!
const room = supabase.channel(ROOM)
room.on('presence', { event: 'sync' }, () => {
  liveEl.textContent = String(Object.keys(room.presenceState()).length)
}).subscribe()

async function pollCount() {
  const { count } = await supabase.from('brushes').select('*', { count: 'exact', head: true })
  if (typeof count === 'number') totalEl.textContent = String(count)
}
pollCount()
setInterval(pollCount, 5000)

// ---------- Bucle ----------
function step(now: number) {
  t = (now / 1000) * 0.25
  ctx.globalCompositeOperation = 'source-over'
  ctx.fillStyle = 'rgba(11,11,18,0.028)'
  ctx.fillRect(0, 0, W, H)
  stepAmbient()
  stepGhosts(now)
  stepReal()
  stepParticles()
}
// Precalentar: el primer frame ya muestra un mural vivo
const t0 = performance.now()
for (let i = 90; i > 0; i--) step(t0 - i * 16)
function frame(now: number) {
  step(now)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
