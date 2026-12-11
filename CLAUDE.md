# Supabase Builder Day CDMX — reglas de trabajo

Cierre: 20:32 · Envío ideal 20:05–20:10 (nunca después de 20:25). Reenviar = votos a cero.

## INVARIANTES
- Nunca romper el deploy en vivo: si algo falla, revertir antes que depurar a ciegas.
- Nunca ampliar alcance sin preguntar. Ante la duda, cortar.
- Nunca subir secretos ni desactivar RLS "para que funcione". En el cliente solo URL + publishable key.
- Si te atoras >5 min, detente y da 2 opciones, la más simple primero.
- Mensajes cortos: qué hiciste, qué sigue, qué necesitas.

## Stack
- Vite + TypeScript + supabase-js, sitio estático multi-página.
- `/` = pantalla grande (proyector, QR, la que graba el preview). `/join` = celular del participante.
- Deploy: Vercel. Repo público en GitHub.

## Compuertas antes de enviar
- `npm run build` exit 0 · URL pública 200 · `/` se anima sola y se explica sin scroll
- `get_advisors` security sin críticos · RLS en todas las tablas
- `git grep -n -i -E "service_role|sb_secret"` vacío
- ≥6 commits de hoy · feature probada escritorio + celular

## Continuidad
Ver PROGRESO.md (una línea por checkpoint).
