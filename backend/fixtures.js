// fixtures.js — Obtención y actualización de partidos

const fetch = require('node-fetch');
const { getDb } = require('./db');

const API_KEY = process.env.FOOTBALL_API_KEY || '';
const API_BASE = 'https://api.football-data.org/v4';

// Código ISO de país → código de bandera (flagcdn usa ISO 3166-1 alpha-2)
// Mapeo de nombres de equipos a códigos de país
const TEAM_TO_CODE = {
  'Argentina': 'ar', 'Brazil': 'br', 'France': 'fr', 'Germany': 'de',
  'Spain': 'es', 'England': 'gb-eng', 'Portugal': 'pt', 'Netherlands': 'nl',
  'Belgium': 'be', 'Italy': 'it', 'Uruguay': 'uy', 'Croatia': 'hr',
  'Morocco': 'ma', 'Senegal': 'sn', 'Japan': 'jp', 'South Korea': 'kr',
  'Australia': 'au', 'Switzerland': 'ch', 'USA': 'us', 'Mexico': 'mx',
  'Canada': 'ca', 'Ecuador': 'ec', 'Colombia': 'co', 'Chile': 'cl',
  'Peru': 'pe', 'Venezuela': 've', 'Paraguay': 'py', 'Bolivia': 'bo',
  'Poland': 'pl', 'Denmark': 'dk', 'Sweden': 'se', 'Norway': 'no',
  'Serbia': 'rs', 'Ukraine': 'ua', 'Turkey': 'tr', 'Czech Republic': 'cz',
  'Austria': 'at', 'Hungary': 'hu', 'Romania': 'ro', 'Greece': 'gr',
  'Scotland': 'gb-sct', 'Wales': 'gb-wls', 'Ireland': 'ie',
  'Saudi Arabia': 'sa', 'Iran': 'ir', 'Qatar': 'qa', 'South Africa': 'za',
  'Ghana': 'gh', 'Nigeria': 'ng', 'Cameroon': 'cm', 'Egypt': 'eg',
  'Tunisia': 'tn', 'Algeria': 'dz', 'Ivory Coast': 'ci', 'Mali': 'ml',
  'New Zealand': 'nz', 'Costa Rica': 'cr', 'Panama': 'pa', 'Honduras': 'hn',
  'Jamaica': 'jm', 'Trinidad and Tobago': 'tt',
  'Slovenia': 'si', 'Slovakia': 'sk', 'Albania': 'al', 'Georgia': 'ge',
  'TBD': 'un',
};

function getTeamCode(name) {
  return TEAM_TO_CODE[name] || 'un';
}

// Fixture estático del Mundial 2026 (Fase de Grupos — fechas aproximadas confirmadas)
// Se usa como fallback si no hay API key o falla la API
const STATIC_FIXTURES = [
  // Grupo A
  { id: 'wc26_001', home: 'USA', away: 'Brazil', date: '2026-06-11T20:00:00', venue: 'MetLife Stadium, New York', stage: 'Grupo A' },
  { id: 'wc26_002', home: 'Mexico', away: 'Argentina', date: '2026-06-12T00:00:00', venue: 'Azteca, Ciudad de México', stage: 'Grupo A' },
  { id: 'wc26_003', home: 'Brazil', away: 'Mexico', date: '2026-06-16T20:00:00', venue: 'SoFi Stadium, Los Angeles', stage: 'Grupo A' },
  { id: 'wc26_004', home: 'Argentina', away: 'USA', date: '2026-06-17T00:00:00', venue: 'MetLife Stadium, New York', stage: 'Grupo A' },
  { id: 'wc26_005', home: 'Brazil', away: 'Argentina', date: '2026-06-21T00:00:00', venue: 'MetLife Stadium, New York', stage: 'Grupo A' },
  { id: 'wc26_006', home: 'USA', away: 'Mexico', date: '2026-06-21T20:00:00', venue: 'Azteca, Ciudad de México', stage: 'Grupo A' },
  // Grupo B
  { id: 'wc26_007', home: 'Spain', away: 'France', date: '2026-06-12T20:00:00', venue: 'AT&T Stadium, Dallas', stage: 'Grupo B' },
  { id: 'wc26_008', home: 'Germany', away: 'England', date: '2026-06-13T00:00:00', venue: 'Rose Bowl, Los Angeles', stage: 'Grupo B' },
  { id: 'wc26_009', home: 'France', away: 'Germany', date: '2026-06-17T20:00:00', venue: 'Levi\'s Stadium, San Francisco', stage: 'Grupo B' },
  { id: 'wc26_010', home: 'England', away: 'Spain', date: '2026-06-18T00:00:00', venue: 'Lincoln Financial Field, Philadelphia', stage: 'Grupo B' },
  { id: 'wc26_011', home: 'France', away: 'England', date: '2026-06-22T00:00:00', venue: 'MetLife Stadium, New York', stage: 'Grupo B' },
  { id: 'wc26_012', home: 'Germany', away: 'Spain', date: '2026-06-22T20:00:00', venue: 'Estadio Akron, Guadalajara', stage: 'Grupo B' },
  // Grupo C
  { id: 'wc26_013', home: 'Portugal', away: 'Netherlands', date: '2026-06-13T20:00:00', venue: 'Gillette Stadium, Boston', stage: 'Grupo C' },
  { id: 'wc26_014', home: 'Morocco', away: 'Croatia', date: '2026-06-14T00:00:00', venue: 'Estadio BBVA, Monterrey', stage: 'Grupo C' },
  { id: 'wc26_015', home: 'Netherlands', away: 'Morocco', date: '2026-06-18T20:00:00', venue: 'AT&T Stadium, Dallas', stage: 'Grupo C' },
  { id: 'wc26_016', home: 'Croatia', away: 'Portugal', date: '2026-06-19T00:00:00', venue: 'Rose Bowl, Los Angeles', stage: 'Grupo C' },
  { id: 'wc26_017', home: 'Netherlands', away: 'Croatia', date: '2026-06-23T00:00:00', venue: 'Gillette Stadium, Boston', stage: 'Grupo C' },
  { id: 'wc26_018', home: 'Portugal', away: 'Morocco', date: '2026-06-23T20:00:00', venue: 'SoFi Stadium, Los Angeles', stage: 'Grupo C' },
  // Grupo D
  { id: 'wc26_019', home: 'Uruguay', away: 'Colombia', date: '2026-06-14T20:00:00', venue: 'Hard Rock Stadium, Miami', stage: 'Grupo D' },
  { id: 'wc26_020', home: 'Japan', away: 'South Korea', date: '2026-06-15T00:00:00', venue: 'Levi\'s Stadium, San Francisco', stage: 'Grupo D' },
  { id: 'wc26_021', home: 'Colombia', away: 'Japan', date: '2026-06-19T20:00:00', venue: 'Estadio BBVA, Monterrey', stage: 'Grupo D' },
  { id: 'wc26_022', home: 'South Korea', away: 'Uruguay', date: '2026-06-20T00:00:00', venue: 'AT&T Stadium, Dallas', stage: 'Grupo D' },
  { id: 'wc26_023', home: 'Colombia', away: 'South Korea', date: '2026-06-24T00:00:00', venue: 'Levi\'s Stadium, San Francisco', stage: 'Grupo D' },
  { id: 'wc26_024', home: 'Japan', away: 'Uruguay', date: '2026-06-24T20:00:00', venue: 'Hard Rock Stadium, Miami', stage: 'Grupo D' },
  // Fase eliminatoria (TBD)
  { id: 'wc26_r16_1', home: 'TBD', away: 'TBD', date: '2026-06-29T20:00:00', venue: 'TBD', stage: 'Octavos de Final' },
  { id: 'wc26_r16_2', home: 'TBD', away: 'TBD', date: '2026-06-30T00:00:00', venue: 'TBD', stage: 'Octavos de Final' },
  { id: 'wc26_r16_3', home: 'TBD', away: 'TBD', date: '2026-07-01T20:00:00', venue: 'TBD', stage: 'Octavos de Final' },
  { id: 'wc26_r16_4', home: 'TBD', away: 'TBD', date: '2026-07-02T00:00:00', venue: 'TBD', stage: 'Octavos de Final' },
  { id: 'wc26_qf_1', home: 'TBD', away: 'TBD', date: '2026-07-07T20:00:00', venue: 'TBD', stage: 'Cuartos de Final' },
  { id: 'wc26_qf_2', home: 'TBD', away: 'TBD', date: '2026-07-08T00:00:00', venue: 'TBD', stage: 'Cuartos de Final' },
  { id: 'wc26_sf_1', home: 'TBD', away: 'TBD', date: '2026-07-14T20:00:00', venue: 'TBD', stage: 'Semifinal' },
  { id: 'wc26_sf_2', home: 'TBD', away: 'TBD', date: '2026-07-15T00:00:00', venue: 'TBD', stage: 'Semifinal' },
  { id: 'wc26_final', home: 'TBD', away: 'TBD', date: '2026-07-19T21:00:00', venue: 'MetLife Stadium, New York', stage: 'Final' },
];

async function fetchFromAPI() {
  if (!API_KEY) return null;

  try {
    // Mundial 2026 = competición 2000 en football-data.org (FIFA World Cup)
    const res = await fetch(`${API_BASE}/competitions/WC/matches`, {
      headers: { 'X-Auth-Token': API_KEY }
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.matches || null;
  } catch (e) {
    console.error('API fetch error:', e.message);
    return null;
  }
}

async function syncFixtures() {
  const db = getDb();
  const apiMatches = await fetchFromAPI();

  if (apiMatches && apiMatches.length > 0) {
    // Usar datos de la API
    const upsert = db.prepare(`
      INSERT INTO matches (external_id, home_team, away_team, home_team_code, away_team_code,
        match_date, venue, stage, status, home_score, away_score, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(external_id) DO UPDATE SET
        status = excluded.status,
        home_score = excluded.home_score,
        away_score = excluded.away_score,
        updated_at = datetime('now')
    `);

    const insertMany = db.transaction((matches) => {
      for (const m of matches) {
        const homeName = m.homeTeam?.name || m.homeTeam?.shortName || 'TBD';
        const awayName = m.awayTeam?.name || m.awayTeam?.shortName || 'TBD';
        upsert.run(
          String(m.id),
          homeName,
          awayName,
          getTeamCode(homeName),
          getTeamCode(awayName),
          m.utcDate,
          m.venue || 'TBD',
          m.stage || 'Group Stage',
          m.status || 'TIMED',
          m.score?.fullTime?.home ?? null,
          m.score?.fullTime?.away ?? null,
        );
      }
    });
    insertMany(apiMatches);
    return { source: 'api', count: apiMatches.length };
  } else {
    // Fallback: fixture estático
    const upsert = db.prepare(`
      INSERT INTO matches (external_id, home_team, away_team, home_team_code, away_team_code,
        match_date, venue, stage, status, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'TIMED', datetime('now'))
      ON CONFLICT(external_id) DO NOTHING
    `);

    const insertMany = db.transaction((fixtures) => {
      for (const f of fixtures) {
        upsert.run(
          f.id, f.home, f.away,
          getTeamCode(f.home), getTeamCode(f.away),
          f.date, f.venue, f.stage
        );
      }
    });
    insertMany(STATIC_FIXTURES);
    return { source: 'static', count: STATIC_FIXTURES.length };
  }
}

async function updateResults() {
  const db = getDb();
  if (!API_KEY) return { updated: 0, message: 'No API key configured' };

  try {
    const res = await fetch(`${API_BASE}/competitions/WC/matches?status=FINISHED`, {
      headers: { 'X-Auth-Token': API_KEY }
    });
    if (!res.ok) return { updated: 0, message: 'API error' };

    const data = await res.json();
    const matches = data.matches || [];

    const update = db.prepare(`
      UPDATE matches SET
        status = 'FINISHED',
        home_score = ?,
        away_score = ?,
        updated_at = datetime('now')
      WHERE external_id = ?
    `);

    const updateMany = db.transaction((ms) => {
      for (const m of ms) {
        update.run(
          m.score?.fullTime?.home ?? 0,
          m.score?.fullTime?.away ?? 0,
          String(m.id)
        );
      }
    });

    updateMany(matches);
    return { updated: matches.length };
  } catch (e) {
    return { updated: 0, error: e.message };
  }
}

module.exports = { syncFixtures, updateResults, TEAM_TO_CODE };
