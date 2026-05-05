# 🏆 Prode Mundial 2026

Webapp completa para pronosticar el Mundial de fútbol. Frontend estático (Netlify) + backend Node.js (Render free tier).

## Arquitectura

```
frontend/          → HTML/CSS/JS estático → Netlify
backend/           → Express + SQLite     → Render.com (free)
```

La DB es SQLite en disco en Render. El frontend hace polling al backend cada 60s. Los puntajes se recalculan automáticamente vía cron cada 5 minutos.

---

## Setup local

### 1. Clonar y preparar backend

```bash
cd backend
npm install
cp .env.example .env
# Editar .env (ver sección Variables de entorno)
node setup.js    # inicializa DB y carga fixtures
npm start        # servidor en http://localhost:3001
```

### 2. Servir frontend localmente

```bash
cd frontend/public
# Cualquier servidor estático:
npx serve .
# o:
python3 -m http.server 8080
```

Abrir `http://localhost:8080`. El frontend apunta a `http://localhost:3001` por defecto.

---

## Variables de entorno (backend/.env)

| Variable | Descripción | Default |
|----------|-------------|---------|
| `PORT` | Puerto del servidor | `3001` |
| `FRONTEND_URL` | URL del frontend para CORS | `*` |
| `FOOTBALL_API_KEY` | API key de football-data.org (opcional) | — |
| `ADMIN_KEY` | Clave para cargar resultados manualmente | `admin123` |
| `ACTUAL_CHAMPION` | Equipo campeón real (al final del torneo) | — |
| `DB_PATH` | Ruta del archivo SQLite | `./prode.db` |

### API Key gratuita (recomendado)

1. Registrarse en https://www.football-data.org/client/register
2. Free tier: 10 req/min, Mundial incluido
3. Copiar la key en `FOOTBALL_API_KEY`

**Sin API key**: el sistema carga el fixture estático del Mundial 2026. Los resultados se cargan manualmente desde el panel Admin.

---

## Deploy

### Backend → Render.com (gratis)

1. Crear cuenta en https://render.com
2. New → Web Service → conectar repo GitHub
3. Configurar:
   - **Root directory**: `backend`
   - **Build command**: `npm install`
   - **Start command**: `npm start`
   - **Plan**: Free
4. En Environment → agregar variables:
   - `FOOTBALL_API_KEY` = tu key
   - `ADMIN_KEY` = clave segura
   - `FRONTEND_URL` = URL de Netlify (paso siguiente)
   - `DB_PATH` = `/opt/render/project/src/prode.db`
5. Deploy → copiar la URL del servicio (ej: `https://prode-mundial.onrender.com`)

> ⚠️ Free tier de Render duerme tras 15 min de inactividad. El primer request puede tardar ~30s. Para evitarlo: usar UptimeRobot para hacer ping cada 10 min (gratis).

### Frontend → Netlify (gratis)

1. Editar `frontend/public/index.html` → línea:
   ```js
   const API = window.BACKEND_URL || 'http://localhost:3001';
   ```
   Cambiar a:
   ```js
   const API = 'https://tu-backend.onrender.com';
   ```
2. Crear cuenta en https://netlify.com
3. New site → Deploy manually → arrastrar la carpeta `frontend/public`
4. Copiar la URL de Netlify → actualizar `FRONTEND_URL` en Render
5. Compartir la URL con los participantes ✅

---

## Endpoints

| Método | Path | Descripción |
|--------|------|-------------|
| `GET` | `/health` | Healthcheck |
| `POST` | `/users` | Crear/recuperar usuario |
| `GET` | `/users/:id` | Datos de usuario |
| `GET` | `/matches` | Todos los partidos |
| `POST` | `/predictions` | Guardar predicción |
| `GET` | `/predictions/:user_id` | Predicciones de un usuario |
| `POST` | `/champion` | Guardar predicción de campeón |
| `GET` | `/champion/:user_id` | Predicción de campeón |
| `GET` | `/leaderboard` | Tabla de posiciones |
| `GET` | `/results/update` | Trigger actualización de resultados |
| `POST` | `/admin/result` | Cargar resultado manualmente (requiere ADMIN_KEY) |

---

## Sistema de puntaje

```
Resultado exacto (goles local Y visitante)  →  4 pts  (3 base + 1 extra)
Solo acierta ganador o empate               →  3 pts
Predicción incorrecta                       →  0 pts
Campeón correcto                            → +3 pts adicionales
```

---

## Cargar resultados manualmente (sin API key)

1. Ir a la tab **Admin** en la webapp
2. Ingresar la clave admin (`ADMIN_KEY` del .env)
3. Seleccionar partido → ingresar goles → Guardar
4. Los puntajes se recalculan automáticamente

---

## Estructura del proyecto

```
prode-mundial/
├── backend/
│   ├── server.js        ← Express app principal
│   ├── db.js            ← Inicialización SQLite
│   ├── fixtures.js      ← Fetch/sync de partidos
│   ├── scoring.js       ← Lógica de puntaje
│   ├── setup.js         ← Script de setup inicial
│   ├── render.yaml      ← Config de deploy en Render
│   ├── .env.example     ← Template de variables
│   └── package.json
└── frontend/
    ├── public/
    │   └── index.html   ← SPA completa (HTML+CSS+JS)
    └── netlify.toml     ← Config de Netlify
```
