import './style.css'
import QRCode from 'qrcode'

// --- QR hacia /join ---
const joinUrl = `${location.origin}/join`
const qr = document.getElementById('qr') as HTMLCanvasElement
QRCode.toCanvas(qr, joinUrl, { width: 560, margin: 1, color: { dark: '#0b0b12', light: '#ffffff' } })
document.getElementById('joinUrl')!.textContent = joinUrl.replace(/^https?:\/\//, '')

// --- Animación provisional (se reemplaza por la feature elegida) ---
const cv = document.getElementById('art') as HTMLCanvasElement
const ctx = cv.getContext('2d')!
let W = 0, H = 0
function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2)
  W = cv.width = innerWidth * dpr
  H = cv.height = innerHeight * dpr
  ctx.fillStyle = '#0b0b12'
  ctx.fillRect(0, 0, W, H)
}
addEventListener('resize', resize)
resize()

type P = { x: number; y: number; h: number }
const ps: P[] = Array.from({ length: 900 }, () => ({ x: Math.random() * W, y: Math.random() * H, h: Math.random() * 360 }))
let t = 0
function frame() {
  t += 0.003
  ctx.fillStyle = 'rgba(11,11,18,0.06)'
  ctx.fillRect(0, 0, W, H)
  for (const p of ps) {
    const a = Math.sin(p.x * 0.0021 + t) * 2.2 + Math.cos(p.y * 0.0018 - t * 1.3) * 2.2
    const nx = p.x + Math.cos(a) * 2.4
    const ny = p.y + Math.sin(a) * 2.4
    ctx.strokeStyle = `hsla(${(p.h + t * 40) % 360}, 90%, 62%, 0.55)`
    ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(nx, ny); ctx.stroke()
    p.x = nx; p.y = ny
    if (p.x < 0 || p.x > W || p.y < 0 || p.y > H) { p.x = Math.random() * W; p.y = Math.random() * H }
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
