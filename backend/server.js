// server.js — Backend principal del Prode Mundial 2026

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const { getDb } = require('./db');
const { syncFixtures, updateResults } = require('./fixtures');
const { calcMatchPoints, calcChampionPoints } = require('./scoring');

const app = express();
const PORT = process.env.PORT || 3001;
const FRONTEND_URL = process.env.FRONTEND_URL || '*';

// ─── Middleware ────────────────────────────────────────────────────────────────
app.use(express.json());
app.use(cors({
  origin: FRONTEND_URL === '*' ? true : FRONTEND_URL,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
}));

// ─── Health ────────────────────────────────────────────────────────────────────
app.get('/health', (req, res) => res.json({ ok: true, ts: new Date().toISOString() }));

// ─── Usuarios ──────────────────────────────────────────────────────────────────
// POST /users — crea o recupera usuario por nombre
app.post('/users', (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Nombre requerido' });

  const db = getDb();
  const trimmed = name.trim();

  try {
    // Migración: agregar columna avatar si no existe (para DBs existentes)
    try { db.prepare(`ALTER TABLE users ADD COLUMN avatar TEXT`).run(); } catch {}

    db.prepare(`INSERT OR IGNORE INTO users (name) VALUES (?)`).run(trimmed);
    const user = db.prepare(`SELECT id, name FROM users WHERE name = ?`).get(trimmed);
    db.prepare(`INSERT OR IGNORE INTO leaderboard (user_id, total_points) VALUES (?, 0)`).run(user.id);
    res.json(user);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /users/:id
app.get('/users/:id', (req, res) => {
  const db = getDb();
  const user = db.prepare(`SELECT id, name FROM users WHERE id = ?`).get(req.params.id);
  if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
  res.json(user);
});

// ─── Avatar ────────────────────────────────────────────────────────────────────
// GET /avatar/:user_id
app.get('/avatar/:user_id', (req, res) => {
  const db = getDb();
  try {
    const row = db.prepare(`SELECT avatar FROM users WHERE id = ?`).get(req.params.user_id);
    if (!row) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json({ avatar: row.avatar || null });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /avatar — guarda avatar base64
app.post('/avatar', (req, res) => {
  const { user_id, avatar } = req.body;
  if (!user_id || !avatar) return res.status(400).json({ error: 'Faltan campos' });

  // Validar que es base64 de imagen y no supera ~300KB (imagen 200x200 JPEG)
  if (!avatar.startsWith('data:image/')) return res.status(400).json({ error: 'Formato inválido' });
  if (avatar.length > 400000) return res.status(413).json({ error: 'Imagen demasiado grande' });

  const db = getDb();
  try {
    db.prepare(`UPDATE users SET avatar = ? WHERE id = ?`).run(avatar, user_id);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ─── Partidos ──────────────────────────────────────────────────────────────────
// GET /matches — lista todos los partidos
app.get('/matches', (req, res) => {
  const db = getDb();
  const matches = db.prepare(`
    SELECT * FROM matches ORDER BY match_date ASC
  `).all();
  res.json(matches);
});

// GET /matches/:id
app.get('/matches/:id', (req, res) => {
  const db = getDb();
  const match = db.prepare(`SELECT * FROM matches WHERE id = ?`).get(req.params.id);
  if (!match) return res.status(404).json({ error: 'Partido no encontrado' });
  res.json(match);
});

// ─── Predicciones ──────────────────────────────────────────────────────────────
// POST /predictions — guarda o actualiza predicción
app.post('/predictions', (req, res) => {
  const { user_id, match_id, home_score, away_score } = req.body;
  if (!user_id || !match_id || home_score === undefined || away_score === undefined) {
    return res.status(400).json({ error: 'Faltan campos requeridos' });
  }

  const db = getDb();

  // Bloquear si el partido ya comenzó
  const match = db.prepare(`SELECT * FROM matches WHERE id = ?`).get(match_id);
  if (!match) return res.status(404).json({ error: 'Partido no encontrado' });

  const matchTime = new Date(match.match_date);
  if (matchTime <= new Date() && match.status !== 'TIMED' && match.status !== 'SCHEDULED') {
    return res.status(403).json({ error: 'El partido ya comenzó, no se pueden modificar predicciones' });
  }

  try {
    db.prepare(`
      INSERT INTO predictions (user_id, match_id, home_score, away_score)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(user_id, match_id) DO UPDATE SET
        home_score = excluded.home_score,
        away_score = excluded.away_score
    `).run(user_id, match_id, Number(home_score), Number(away_score));

    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /predictions/:user_id — predicciones de un usuario
app.get('/predictions/:user_id', (req, res) => {
  const db = getDb();
  const preds = db.prepare(`
    SELECT p.*, m.home_team, m.away_team, m.match_date, m.status
    FROM predictions p
    JOIN matches m ON m.id = p.match_id
    WHERE p.user_id = ?
  `).all(req.params.user_id);
  res.json(preds);
});

// ─── Campeón ───────────────────────────────────────────────────────────────────
// POST /champion — guarda predicción de campeón
app.post('/champion', (req, res) => {
  const { user_id, team } = req.body;
  if (!user_id || !team) return res.status(400).json({ error: 'Faltan campos' });

  const db = getDb();
  try {
    db.prepare(`
      INSERT INTO champion_predictions (user_id, team)
      VALUES (?, ?)
      ON CONFLICT(user_id) DO UPDATE SET team = excluded.team
    `).run(user_id, team);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /champion/:user_id
app.get('/champion/:user_id', (req, res) => {
  const db = getDb();
  const cp = db.prepare(`SELECT * FROM champion_predictions WHERE user_id = ?`).get(req.params.user_id);
  res.json(cp || null);
});

// ─── Leaderboard ───────────────────────────────────────────────────────────────
// GET /leaderboard
app.get('/leaderboard', (req, res) => {
  const db = getDb();
  const rows = db.prepare(`
    SELECT u.id, u.name, COALESCE(l.total_points, 0) as total_points,
           COALESCE(l.exact_results, 0) as exact_results
    FROM users u
    LEFT JOIN leaderboard l ON l.user_id = u.id
    ORDER BY total_points DESC, exact_results DESC
  `).all();
  res.json(rows);
});

// ─── Actualización de resultados ───────────────────────────────────────────────
// GET /results/update — trigger manual o via cron
app.get('/results/update', async (req, res) => {
  try {
    const result = await updateResults();
    recalcAllPoints();
    res.json({ ok: true, ...result });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Recalcula puntajes de todos los usuarios
function recalcAllPoints() {
  const db = getDb();

  const users = db.prepare(`SELECT id FROM users`).all();
  const finishedMatches = db.prepare(`
    SELECT * FROM matches WHERE status = 'FINISHED'
  `).all();
  const actualChampion = process.env.ACTUAL_CHAMPION || null;

  const recalc = db.transaction(() => {
    for (const user of users) {
      let total = 0;
      let exact = 0;

      // Puntos por partidos
      for (const match of finishedMatches) {
        const pred = db.prepare(`
          SELECT * FROM predictions WHERE user_id = ? AND match_id = ?
        `).get(user.id, match.id);

        if (!pred) continue;

        const pts = calcMatchPoints(pred, match);
        if (pts === 4) exact++;
        total += pts;

        // Actualizar points en la predicción
        db.prepare(`UPDATE predictions SET points = ? WHERE user_id = ? AND match_id = ?`)
          .run(pts, user.id, match.id);
      }

      // Puntos por campeón
      const champPred = db.prepare(`
        SELECT * FROM champion_predictions WHERE user_id = ?
      `).get(user.id);

      if (champPred) {
        const champPts = calcChampionPoints(champPred, actualChampion);
        total += champPts;
        db.prepare(`UPDATE champion_predictions SET points = ? WHERE user_id = ?`)
          .run(champPts, user.id);
      }

      // Actualizar leaderboard
      db.prepare(`
        INSERT INTO leaderboard (user_id, total_points, exact_results, updated_at)
        VALUES (?, ?, ?, datetime('now'))
        ON CONFLICT(user_id) DO UPDATE SET
          total_points = excluded.total_points,
          exact_results = excluded.exact_results,
          updated_at = datetime('now')
      `).run(user.id, total, exact);
    }
  });

  recalc();
}

// ─── Admin: reset DB ───────────────────────────────────────────────────────────
// POST /admin/reset — borra todos los usuarios y predicciones
app.post('/admin/reset', (req, res) => {
  const { admin_key } = req.body;
  const ADMIN_KEY = process.env.ADMIN_KEY || 'admin123';
  if (admin_key !== ADMIN_KEY) return res.status(403).json({ error: 'No autorizado' });
  const db = getDb();
  try {
    db.prepare(`DELETE FROM predictions`).run();
    db.prepare(`DELETE FROM champion_predictions`).run();
    db.prepare(`DELETE FROM leaderboard`).run();
    db.prepare(`DELETE FROM users`).run();
    res.json({ ok: true, message: 'DB limpiada correctamente' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ─── Admin: resultado manual ────────────────────────────────────────────────────
// POST /admin/result — setear resultado manualmente (sin API)
app.post('/admin/result', (req, res) => {
  const { admin_key, match_id, home_score, away_score } = req.body;
  const ADMIN_KEY = process.env.ADMIN_KEY || 'admin123';
  if (admin_key !== ADMIN_KEY) return res.status(403).json({ error: 'No autorizado' });

  const db = getDb();
  try {
    db.prepare(`
      UPDATE matches SET home_score = ?, away_score = ?, status = 'FINISHED', updated_at = datetime('now')
      WHERE id = ?
    `).run(Number(home_score), Number(away_score), match_id);

    recalcAllPoints();
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ─── Init & Start ──────────────────────────────────────────────────────────────
async function init() {
  getDb(); // Inicializa schema
  console.log('🗄️  Base de datos inicializada');

  const sync = await syncFixtures();
  console.log(`⚽ Fixtures cargados: ${sync.count} partidos (fuente: ${sync.source})`);

  // Cron: actualizar resultados cada 5 minutos
  cron.schedule('*/5 * * * *', async () => {
    console.log('🔄 Actualizando resultados...');
    await updateResults();
    recalcAllPoints();
  });

  app.listen(PORT, () => {
    console.log(`🚀 Server corriendo en http://localhost:${PORT}`);
  });
}

init().catch(console.error);
