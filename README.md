# La sala es el lienzo

**Escanea el QR y tu dedo se vuelve un pincel.** Cada trazo viaja por Supabase Realtime y pinta en vivo un mural generativo de partículas que se proyecta en la sala. Hecho en el Supabase Builder Day CDMX.

- En vivo: https://supabase-builder-day-ebon.vercel.app (pantalla grande) · `/join` (celular)

## Cómo funciona

| Pieza | Supabase |
|---|---|
| Trazos del celular → mural | **Realtime Broadcast**. El celular agrupa sus puntos cada ~150 ms y los manda con `httpSend` sin suscribirse; solo la pantalla grande escucha, así 100 celulares no se reenvían trazos entre sí. |
| "N pintando ahora" | **Realtime Presence** (canal `lienzo-sala`, una llave por pincel). |
| "N pinceles en el mural" | **Postgres**: tabla `brushes` (id, color, created_at) con RLS, políticas explícitas y `check` del color; se inserta al primer toque. |
| Nunca vacío | Pinceles fantasma en modo demo cuando nadie pinta. |

Cada persona tiene un id y un color aleatorio guardados en `localStorage`. Sin login.

## Correrlo

```powershell
npm install
npm run dev
```

`src/config.ts` solo contiene la URL del proyecto y la publishable key (públicas por diseño).
