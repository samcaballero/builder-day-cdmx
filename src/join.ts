import './style.css'
import { supabase } from './supabase'
import { STROKES, ROOM, type Seg, hslHex, hexRgb, isHex } from './shared'

function uuid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 15) | 64
  b[8] = (b[8] & 63) | 128
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}
function stored(k: string, make: () => string, ok: (v: string) => boolean): string {
  let v: string | null = null
  try { v = localStorage.getItem(k) } catch {}
  if (!v || !ok(v)) {
    v = make()
    try { localStorage.setItem(k, v) } catch {}
  }
  return v
}

const id = stored('lienzo-id', uuid, (v) => /^[0-9a-f-]{36}$/.test(v))
const color = stored('lienzo-color', () => hslHex(Math.floor(Math.random() * 360), 95, 60), isHex)
const rgb = hexRgb(color)
document.documentElement.style.setProperty('--me', color)

// ---------- Lienzo local: el celular ve su trazo al instante ----------
const cv = document.getElementById('pad') as HTMLCanvasElement
const ctx = cv.getContext('2d')!
let W = 0, H = 0, dpr = 1
function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2)
  W = cv.width = Math.round(innerWidth * dpr)
  H = cv.height = Math.round(innerHeight * dpr)
  ctx.fillStyle = '#0b0b12'
  ctx.fillRect(0, 0, W, H)
}
addEventListener('resize', resize)
resize()

function line(x0: number, y0: number, x1: number, y1: number) {
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(x0, y0)
  ctx.lineTo(x1, y1)
  ctx.strokeStyle = `rgba(${rgb},0.16)`
  ctx.lineWidth = 24 * dpr
  ctx.stroke()
  ctx.strokeStyle = `rgba(${rgb},0.95)`
  ctx.lineWidth = 6 * dpr
  ctx.stroke()
  ctx.globalCompositeOperation = 'source-over'
}
function dot(x: number, y: number) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, 5 * dpr, 0, Math.PI * 2)
  ctx.fill()
}
function fade() {
  ctx.globalCompositeOperation = 'source-over'
  ctx.fillStyle = 'rgba(11,11,18,0.025)'
  ctx.fillRect(0, 0, W, H)
  requestAnimationFrame(fade)
}
requestAnimationFrame(fade)

// ---------- Captura del dedo + lotes ----------
let segs: Seg[] = []
let cur: Seg | null = null
let drawing = false
let last: [number, number] | null = null
let lastQ: [number, number] | null = null
const q = (v: number) => Math.max(0, Math.min(1000, Math.round(v)))

cv.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary) return
  e.preventDefault()
  try { cv.setPointerCapture(e.pointerId) } catch {}
  drawing = true
  document.body.classList.add('painting')
  last = [e.clientX * dpr, e.clientY * dpr]
  lastQ = [q((e.clientX / innerWidth) * 1000), q((e.clientY / innerHeight) * 1000)]
  cur = { n: 1, p: [lastQ[0], lastQ[1]] }
  segs.push(cur)
  dot(last[0], last[1])
  register()
})
cv.addEventListener('pointermove', (e) => {
  if (!drawing || !e.isPrimary) return
  e.preventDefault()
  const x = e.clientX * dpr, y = e.clientY * dpr
  if (last) line(last[0], last[1], x, y)
  last = [x, y]
  const qx = q((e.clientX / innerWidth) * 1000), qy = q((e.clientY / innerHeight) * 1000)
  if (lastQ && Math.abs(qx - lastQ[0]) + Math.abs(qy - lastQ[1]) < 4) return
  lastQ = [qx, qy]
  if (!cur) { cur = { n: 0, p: [] }; segs.push(cur) }
  if (cur.p.length < 200) cur.p.push(qx, qy)
})
const up = (e: PointerEvent) => {
  if (!e.isPrimary) return
  drawing = false
  cur = null
  last = null
}
cv.addEventListener('pointerup', up)
cv.addEventListener('pointercancel', up)

// Solo ENVÍA por Realtime (REST broadcast): el celular no se suscribe a trazos ajenos.
const strokes = supabase.channel(STROKES)
let inflight = false
async function flush() {
  if (inflight) return
  const out = segs.filter((s) => s.p.length)
  if (!out.length) return
  segs = []
  cur = null
  inflight = true
  try { await strokes.httpSend('s', { id, c: color, s: out }) } catch {}
  inflight = false
}
setInterval(flush, 150)

// ---------- Database: el pincel queda registrado al primer toque ----------
let registered = false
try { registered = localStorage.getItem('lienzo-reg') === id } catch {}
async function register() {
  if (registered) return
  registered = true
  const { error } = await supabase.from('brushes').insert({ id, color })
  if (!error || error.code === '23505') {
    try { localStorage.setItem('lienzo-reg', id) } catch {}
  } else {
    registered = false
  }
}

// ---------- Presence: "N pintando ahora" ----------
const countEl = document.getElementById('count')!
const room = supabase.channel(ROOM, { config: { presence: { key: id } } })
room
  .on('presence', { event: 'sync' }, () => {
    countEl.textContent = String(Math.max(1, Object.keys(room.presenceState()).length))
  })
  .subscribe((status) => {
    if (status === 'SUBSCRIBED') room.track({ c: color })
  })
