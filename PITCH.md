# PITCH — La sala es el lienzo (3 min + 2 de preguntas)

En pantalla grande: https://supabase-builder-day-ebon.vercel.app (pantalla completa, F11). Sin slides.

## 0:00–0:15 · Gancho
"Esta pantalla no tiene artista. El artista son ustedes. Saquen el celular y escaneen el QR: su dedo es un pincel."

## 0:15–1:45 · Demo en vivo (90 s)
1. **(0:15)** Señala el QR. "Sin login, sin app. Tocan y ya pintan." Espera a que entren los primeros 5 a 10 y señala el contador: "Miren: **N pintando ahora**. Eso es Presence."
2. **(0:35)** Pinta tú desde tu celular una línea grande y lenta. "Mi trazo sale de mi teléfono y en menos de un segundo está aquí, convertido en partículas que siguen una corriente."
3. **(0:55)** "Cada quien tiene su color. Busquen el suyo." Deja que la sala pinte 20 segundos sin hablar, porque el caos es el momento wow.
4. **(1:20)** Señala "N pinceles en el mural": "Cada pincel nuevo queda guardado en Postgres. Ese número es la gente real que pintó hoy."
5. **(1:35)** "Y si nadie pinta, el mural no se apaga: los pinceles fantasma lo mantienen vivo. Nunca hay pantalla vacía."

## 1:45–2:15 · Cómo lo mueve Supabase (30 s)
- **Realtime Broadcast**: cada celular agrupa sus puntos cada 150 ms y los manda por HTTP **sin suscribirse**. Solo la pantalla grande escucha. Si los 100 celulares escucharan, cada trazo se reenviaría 100 veces y eso no escala.
- **Presence**: el "pintando ahora", sin una sola tabla.
- **Postgres + RLS**: tabla `brushes` con políticas explícitas y `check` del color. Lo que entra anónimo no puede romper nada.
- Todo es un sitio estático en Vercel. No hay servidor propio: el backend completo es Supabase.

## 2:15–2:45 · Por qué importa (30 s)
"Las pantallas de los eventos son para mirar. Esta es para participar. En 10 segundos, 100 desconocidos hicieron una obra juntos. Ese mismo patrón sirve para conciertos, clases, marchas, bodas o museos: cualquier lugar con una pantalla y gente con celular. Y se construyó en una hora porque el tiempo real ya viene resuelto."

## 2:45–3:00 · Cierre
"Si les gustó lo que pintaron, búsquenlo como **La sala es el lienzo** en supabase.com/builderday. Gracias."

---

## Preguntas probables (respuestas cortas)

**1. ¿Escala a 1,000 personas?**
El diseño ya está pensado para eso: los celulares solo envían y únicamente la pantalla escucha, así que el tráfico crece lineal con quien pinta y no al cuadrado. Los lotes de 150 ms reducen ~10x los mensajes. El límite real es la cuota de mensajes por segundo de Realtime en el plan; para un estadio subiría el plan o el intervalo del lote.

**2. ¿Qué pasa con el abuso? Es anónimo y se proyecta en público.**
No hay texto libre: solo coordenadas y un color. El color se valida con `check` en Postgres y RLS solo permite insertar pinceles con color y fecha válidos. Lo peor que alguien puede hacer es pintar feo.

**3. ¿Por qué no usar Postgres Changes en lugar de Broadcast?**
Porque los trazos son efímeros: guardar cada punto en la base sería caro y lento. Por eso los trazos viajan por Broadcast y a Postgres solo va lo que vale persistir, que es quién pintó. Es la herramienta correcta para cada dato.

(Extra si preguntan qué sigue: congelar una postal del mural cada minuto en Storage y armar una galería de la noche.)
