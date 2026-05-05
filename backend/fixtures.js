// fixtures.js — Obtención y actualización de partidos

const fetch = require('node-fetch');
const { getDb } = require('./db');

const API_KEY = process.env.FOOTBALL_API_KEY || '';
const API_BASE = 'https://api.football-data.org/v4';

// Mapeo de nombres de equipos a códigos de bandera (ISO 3166-1 alpha-2)
const TEAM_TO_CODE = {
  'Mexico': 'mx', 'South Africa': 'za', 'South Korea': 'kr', 'Czechia': 'cz',
  'Canada': 'ca', 'Bosnia and Herzegovina': 'ba', 'Qatar': 'qa', 'Switzerland': 'ch',
  'Brazil': 'br', 'Morocco': 'ma', 'Haiti': 'ht', 'Scotland': 'gb-sct',
  'USA': 'us', 'Paraguay': 'py', 'Australia': 'au', 'Turkey': 'tr',
  'Germany': 'de', 'Curacao': 'cw', 'Ivory Coast': 'ci', 'Ecuador': 'ec',
  'Netherlands': 'nl', 'Japan': 'jp', 'Sweden': 'se', 'Tunisia': 'tn',
  'Spain': 'es', 'Cape Verde': 'cv', 'Belgium': 'be', 'Egypt': 'eg',
  'Saudi Arabia': 'sa', 'Uruguay': 'uy', 'Iran': 'ir', 'New Zealand': 'nz',
  'France': 'fr', 'Senegal': 'sn', 'Iraq': 'iq', 'Norway': 'no',
  'Argentina': 'ar', 'Algeria': 'dz', 'Austria': 'at', 'Jordan': 'jo',
  'Portugal': 'pt', 'DR Congo': 'cd', 'England': 'gb-eng', 'Croatia': 'hr',
  'Ghana': 'gh', 'Panama': 'pa', 'Uzbekistan': 'uz', 'Colombia': 'co',
  'TBD': 'un',
};

function getTeamCode(name) {
  return TEAM_TO_CODE[name] || 'un';
}

// Fixture oficial del Mundial 2026 — Fuente: ESPN/FIFA
// Fechas en UTC. Argentina (ART) = UTC-3
const STATIC_FIXTURES = [
  // ── GRUPO A ──────────────────────────────────────────────────────────────
  { id: 'wc26_001', home: 'Mexico',       away: 'South Africa',  date: '2026-06-11T19:00:00Z', venue: 'Estadio Azteca, Ciudad de México',  stage: 'Grupo A' },
  { id: 'wc26_002', home: 'South Korea',  away: 'Czechia',       date: '2026-06-12T02:00:00Z', venue: 'Estadio Akron, Guadalajara',        stage: 'Grupo A' },
  { id: 'wc26_003', home: 'Czechia',      away: 'South Africa',  date: '2026-06-18T17:00:00Z', venue: 'Mercedes-Benz Stadium, Atlanta',    stage: 'Grupo A' },
  { id: 'wc26_004', home: 'Mexico',       away: 'South Korea',   date: '2026-06-19T01:00:00Z', venue: 'Estadio Akron, Guadalajara',        stage: 'Grupo A' },
  { id: 'wc26_005', home: 'South Africa', away: 'South Korea',   date: '2026-06-25T01:00:00Z', venue: 'Estadio BBVA, Monterrey',           stage: 'Grupo A' },
  { id: 'wc26_006', home: 'Czechia',      away: 'Mexico',        date: '2026-06-25T01:00:00Z', venue: 'Estadio Azteca, Ciudad de México',  stage: 'Grupo A' },

  // ── GRUPO B ──────────────────────────────────────────────────────────────
  { id: 'wc26_007', home: 'Canada',                away: 'Bosnia and Herzegovina', date: '2026-06-12T19:00:00Z', venue: 'BMO Field, Toronto',                  stage: 'Grupo B' },
  { id: 'wc26_008', home: 'Qatar',                 away: 'Switzerland',            date: '2026-06-13T18:00:00Z', venue: "Levi's Stadium, San Francisco",        stage: 'Grupo B' },
  { id: 'wc26_009', home: 'Switzerland',           away: 'Bosnia and Herzegovina', date: '2026-06-18T22:00:00Z', venue: 'SoFi Stadium, Los Ángeles',            stage: 'Grupo B' },
  { id: 'wc26_010', home: 'Canada',                away: 'Qatar',                  date: '2026-06-19T01:00:00Z', venue: 'BC Place, Vancouver',                  stage: 'Grupo B' },
  { id: 'wc26_011', home: 'Switzerland',           away: 'Canada',                 date: '2026-06-24T19:00:00Z', venue: 'BC Place, Vancouver',                  stage: 'Grupo B' },
  { id: 'wc26_012', home: 'Bosnia and Herzegovina',away: 'Qatar',                  date: '2026-06-24T19:00:00Z', venue: 'Lumen Field, Seattle',                 stage: 'Grupo B' },

  // ── GRUPO C ──────────────────────────────────────────────────────────────
  { id: 'wc26_013', home: 'Brazil',   away: 'Morocco',  date: '2026-06-13T22:00:00Z', venue: 'MetLife Stadium, Nueva Jersey',         stage: 'Grupo C' },
  { id: 'wc26_014', home: 'Haiti',    away: 'Scotland', date: '2026-06-14T02:00:00Z', venue: 'Gillette Stadium, Boston',              stage: 'Grupo C' },
  { id: 'wc26_015', home: 'Scotland', away: 'Morocco',  date: '2026-06-19T22:00:00Z', venue: 'Gillette Stadium, Boston',              stage: 'Grupo C' },
  { id: 'wc26_016', home: 'Brazil',   away: 'Haiti',    date: '2026-06-20T00:30:00Z', venue: 'Lincoln Financial Field, Philadelphia', stage: 'Grupo C' },
  { id: 'wc26_017', home: 'Morocco',  away: 'Haiti',    date: '2026-06-24T22:00:00Z', venue: 'Mercedes-Benz Stadium, Atlanta',        stage: 'Grupo C' },
  { id: 'wc26_018', home: 'Brazil',   away: 'Scotland', date: '2026-06-24T22:00:00Z', venue: 'Hard Rock Stadium, Miami',              stage: 'Grupo C' },

  // ── GRUPO D ──────────────────────────────────────────────────────────────
  { id: 'wc26_019', home: 'USA',       away: 'Paraguay',  date: '2026-06-12T02:00:00Z', venue: 'SoFi Stadium, Los Ángeles',     stage: 'Grupo D' },
  { id: 'wc26_020', home: 'Australia', away: 'Turkey',    date: '2026-06-14T04:00:00Z', venue: 'BC Place, Vancouver',           stage: 'Grupo D' },
  { id: 'wc26_021', home: 'USA',       away: 'Australia', date: '2026-06-19T19:00:00Z', venue: 'Lumen Field, Seattle',          stage: 'Grupo D' },
  { id: 'wc26_022', home: 'Turkey',    away: 'Paraguay',  date: '2026-06-20T03:00:00Z', venue: "Levi's Stadium, San Francisco", stage: 'Grupo D' },
  { id: 'wc26_023', home: 'Paraguay',  away: 'Australia', date: '2026-06-26T02:00:00Z', venue: "Levi's Stadium, San Francisco", stage: 'Grupo D' },
  { id: 'wc26_024', home: 'Turkey',    away: 'USA',       date: '2026-06-26T02:00:00Z', venue: 'SoFi Stadium, Los Ángeles',     stage: 'Grupo D' },

  // ── GRUPO E ──────────────────────────────────────────────────────────────
  { id: 'wc26_025', home: 'Germany',     away: 'Curacao',     date: '2026-06-14T17:00:00Z', venue: 'NRG Stadium, Houston',                  stage: 'Grupo E' },
  { id: 'wc26_026', home: 'Ivory Coast', away: 'Ecuador',     date: '2026-06-14T23:00:00Z', venue: 'Lincoln Financial Field, Philadelphia',  stage: 'Grupo E' },
  { id: 'wc26_027', home: 'Germany',     away: 'Ivory Coast', date: '2026-06-20T20:00:00Z', venue: 'BMO Field, Toronto',                    stage: 'Grupo E' },
  { id: 'wc26_028', home: 'Ecuador',     away: 'Curacao',     date: '2026-06-21T02:00:00Z', venue: 'Arrowhead Stadium, Kansas City',         stage: 'Grupo E' },
  { id: 'wc26_029', home: 'Curacao',     away: 'Ivory Coast', date: '2026-06-25T20:00:00Z', venue: 'Lincoln Financial Field, Philadelphia',  stage: 'Grupo E' },
  { id: 'wc26_030', home: 'Ecuador',     away: 'Germany',     date: '2026-06-25T20:00:00Z', venue: 'MetLife Stadium, Nueva Jersey',          stage: 'Grupo E' },

  // ── GRUPO F ──────────────────────────────────────────────────────────────
  { id: 'wc26_031', home: 'Netherlands', away: 'Japan',       date: '2026-06-14T20:00:00Z', venue: 'AT&T Stadium, Dallas',           stage: 'Grupo F' },
  { id: 'wc26_032', home: 'Sweden',      away: 'Tunisia',     date: '2026-06-15T02:00:00Z', venue: 'Estadio BBVA, Monterrey',         stage: 'Grupo F' },
  { id: 'wc26_033', home: 'Netherlands', away: 'Sweden',      date: '2026-06-20T17:00:00Z', venue: 'NRG Stadium, Houston',            stage: 'Grupo F' },
  { id: 'wc26_034', home: 'Tunisia',     away: 'Japan',       date: '2026-06-21T04:00:00Z', venue: 'Estadio BBVA, Monterrey',         stage: 'Grupo F' },
  { id: 'wc26_035', home: 'Japan',       away: 'Sweden',      date: '2026-06-25T23:00:00Z', venue: 'AT&T Stadium, Dallas',           stage: 'Grupo F' },
  { id: 'wc26_036', home: 'Tunisia',     away: 'Netherlands', date: '2026-06-25T23:00:00Z', venue: 'Arrowhead Stadium, Kansas City',  stage: 'Grupo F' },

  // ── GRUPO G ──────────────────────────────────────────────────────────────
  { id: 'wc26_037', home: 'Belgium',     away: 'Egypt',       date: '2026-06-15T19:00:00Z', venue: 'Lumen Field, Seattle',      stage: 'Grupo G' },
  { id: 'wc26_038', home: 'Iran',        away: 'New Zealand', date: '2026-06-16T01:00:00Z', venue: 'SoFi Stadium, Los Ángeles', stage: 'Grupo G' },
  { id: 'wc26_039', home: 'Belgium',     away: 'Iran',        date: '2026-06-21T19:00:00Z', venue: 'SoFi Stadium, Los Ángeles', stage: 'Grupo G' },
  { id: 'wc26_040', home: 'New Zealand', away: 'Egypt',       date: '2026-06-22T01:00:00Z', venue: 'BC Place, Vancouver',       stage: 'Grupo G' },
  { id: 'wc26_041', home: 'Egypt',       away: 'Iran',        date: '2026-06-27T03:00:00Z', venue: 'Lumen Field, Seattle',      stage: 'Grupo G' },
  { id: 'wc26_042', home: 'New Zealand', away: 'Belgium',     date: '2026-06-27T03:00:00Z', venue: 'BC Place, Vancouver',       stage: 'Grupo G' },

  // ── GRUPO H ──────────────────────────────────────────────────────────────
  { id: 'wc26_043', home: 'Spain',        away: 'Cape Verde',   date: '2026-06-15T16:00:00Z', venue: 'Mercedes-Benz Stadium, Atlanta', stage: 'Grupo H' },
  { id: 'wc26_044', home: 'Saudi Arabia', away: 'Uruguay',      date: '2026-06-15T22:00:00Z', venue: 'Hard Rock Stadium, Miami',       stage: 'Grupo H' },
  { id: 'wc26_045', home: 'Spain',        away: 'Saudi Arabia', date: '2026-06-21T16:00:00Z', venue: 'Mercedes-Benz Stadium, Atlanta', stage: 'Grupo H' },
  { id: 'wc26_046', home: 'Uruguay',      away: 'Cape Verde',   date: '2026-06-21T22:00:00Z', venue: 'Hard Rock Stadium, Miami',       stage: 'Grupo H' },
  { id: 'wc26_047', home: 'Cape Verde',   away: 'Saudi Arabia', date: '2026-06-26T23:00:00Z', venue: 'NRG Stadium, Houston',           stage: 'Grupo H' },
  { id: 'wc26_048', home: 'Uruguay',      away: 'Spain',        date: '2026-06-26T23:00:00Z', venue: 'Estadio Akron, Guadalajara',     stage: 'Grupo H' },

  // ── GRUPO I ──────────────────────────────────────────────────────────────
  { id: 'wc26_049', home: 'France',  away: 'Senegal', date: '2026-06-16T19:00:00Z', venue: 'MetLife Stadium, Nueva Jersey',         stage: 'Grupo I' },
  { id: 'wc26_050', home: 'Iraq',    away: 'Norway',  date: '2026-06-16T22:00:00Z', venue: 'Gillette Stadium, Boston',              stage: 'Grupo I' },
  { id: 'wc26_051', home: 'France',  away: 'Iraq',    date: '2026-06-22T21:00:00Z', venue: 'Lincoln Financial Field, Philadelphia', stage: 'Grupo I' },
  { id: 'wc26_052', home: 'Norway',  away: 'Senegal', date: '2026-06-23T00:00:00Z', venue: 'MetLife Stadium, Nueva Jersey',         stage: 'Grupo I' },
  { id: 'wc26_053', home: 'Norway',  away: 'France',  date: '2026-06-26T19:00:00Z', venue: 'Gillette Stadium, Boston',              stage: 'Grupo I' },
  { id: 'wc26_054', home: 'Senegal', away: 'Iraq',    date: '2026-06-26T19:00:00Z', venue: 'BMO Field, Toronto',                    stage: 'Grupo I' },

  // ── GRUPO J ──────────────────────────────────────────────────────────────
  { id: 'wc26_055', home: 'Argentina', away: 'Algeria',   date: '2026-06-17T01:00:00Z', venue: 'Arrowhead Stadium, Kansas City',  stage: 'Grupo J' },
  { id: 'wc26_056', home: 'Austria',   away: 'Jordan',    date: '2026-06-17T04:00:00Z', venue: "Levi's Stadium, San Francisco",   stage: 'Grupo J' },
  { id: 'wc26_057', home: 'Argentina', away: 'Austria',   date: '2026-06-22T17:00:00Z', venue: 'AT&T Stadium, Dallas',            stage: 'Grupo J' },
  { id: 'wc26_058', home: 'Jordan',    away: 'Algeria',   date: '2026-06-23T03:00:00Z', venue: "Levi's Stadium, San Francisco",   stage: 'Grupo J' },
  { id: 'wc26_059', home: 'Algeria',   away: 'Austria',   date: '2026-06-28T02:00:00Z', venue: 'Arrowhead Stadium, Kansas City',  stage: 'Grupo J' },
  { id: 'wc26_060', home: 'Jordan',    away: 'Argentina', date: '2026-06-28T02:00:00Z', venue: 'AT&T Stadium, Dallas',            stage: 'Grupo J' },

  // ── GRUPO K ──────────────────────────────────────────────────────────────
  { id: 'wc26_061', home: 'Portugal',   away: 'DR Congo',   date: '2026-06-17T17:00:00Z', venue: 'NRG Stadium, Houston',             stage: 'Grupo K' },
  { id: 'wc26_062', home: 'Uzbekistan', away: 'Colombia',   date: '2026-06-18T02:00:00Z', venue: 'Estadio Azteca, Ciudad de México',  stage: 'Grupo K' },
  { id: 'wc26_063', home: 'Portugal',   away: 'Uzbekistan', date: '2026-06-23T17:00:00Z', venue: 'NRG Stadium, Houston',             stage: 'Grupo K' },
  { id: 'wc26_064', home: 'Colombia',   away: 'DR Congo',   date: '2026-06-24T02:00:00Z', venue: 'Estadio Akron, Guadalajara',       stage: 'Grupo K' },
  { id: 'wc26_065', home: 'Colombia',   away: 'Portugal',   date: '2026-06-27T23:30:00Z', venue: 'Hard Rock Stadium, Miami',         stage: 'Grupo K' },
  { id: 'wc26_066', home: 'DR Congo',   away: 'Uzbekistan', date: '2026-06-27T23:30:00Z', venue: 'Mercedes-Benz Stadium, Atlanta',   stage: 'Grupo K' },

  // ── GRUPO L ──────────────────────────────────────────────────────────────
  { id: 'wc26_067', home: 'England', away: 'Croatia', date: '2026-06-17T20:00:00Z', venue: 'AT&T Stadium, Dallas',                  stage: 'Grupo L' },
  { id: 'wc26_068', home: 'Ghana',   away: 'Panama',  date: '2026-06-17T23:00:00Z', venue: 'BMO Field, Toronto',                    stage: 'Grupo L' },
  { id: 'wc26_069', home: 'England', away: 'Ghana',   date: '2026-06-23T20:00:00Z', venue: 'Gillette Stadium, Boston',              stage: 'Grupo L' },
  { id: 'wc26_070', home: 'Panama',  away: 'Croatia', date: '2026-06-23T23:00:00Z', venue: 'BMO Field, Toronto',                    stage: 'Grupo L' },
  { id: 'wc26_071', home: 'Croatia', away: 'Ghana',   date: '2026-06-27T21:00:00Z', venue: 'Lincoln Financial Field, Philadelphia',  stage: 'Grupo L' },
  { id: 'wc26_072', home: 'Panama',  away: 'England', date: '2026-06-27T21:00:00Z', venue: 'MetLife Stadium, Nueva Jersey',          stage: 'Grupo L' },

  // ── 16avos de Final ───────────────────────────────────────────────────────
  { id: 'wc26_r32_01', home: 'TBD', away: 'TBD', date: '2026-06-28T22:00:00Z', venue: 'SoFi Stadium, Los Ángeles',      stage: '16avos de Final' },
  { id: 'wc26_r32_02', home: 'TBD', away: 'TBD', date: '2026-06-29T19:00:00Z', venue: 'Gillette Stadium, Boston',       stage: '16avos de Final' },
  { id: 'wc26_r32_03', home: 'TBD', away: 'TBD', date: '2026-06-29T22:00:00Z', venue: 'Estadio BBVA, Monterrey',        stage: '16avos de Final' },
  { id: 'wc26_r32_04', home: 'TBD', away: 'TBD', date: '2026-06-30T01:00:00Z', venue: 'NRG Stadium, Houston',           stage: '16avos de Final' },
  { id: 'wc26_r32_05', home: 'TBD', away: 'TBD', date: '2026-06-30T19:00:00Z', venue: 'MetLife Stadium, Nueva Jersey',  stage: '16avos de Final' },
  { id: 'wc26_r32_06', home: 'TBD', away: 'TBD', date: '2026-06-30T22:00:00Z', venue: 'AT&T Stadium, Dallas',           stage: '16avos de Final' },
  { id: 'wc26_r32_07', home: 'TBD', away: 'TBD', date: '2026-07-01T01:00:00Z', venue: 'Estadio Azteca, Ciudad de México', stage: '16avos de Final' },
  { id: 'wc26_r32_08', home: 'TBD', away: 'TBD', date: '2026-07-01T19:00:00Z', venue: 'Mercedes-Benz Stadium, Atlanta', stage: '16avos de Final' },
  { id: 'wc26_r32_09', home: 'TBD', away: 'TBD', date: '2026-07-01T22:00:00Z', venue: "Levi's Stadium, San Francisco",  stage: '16avos de Final' },
  { id: 'wc26_r32_10', home: 'TBD', away: 'TBD', date: '2026-07-02T01:00:00Z', venue: 'Lumen Field, Seattle',           stage: '16avos de Final' },
  { id: 'wc26_r32_11', home: 'TBD', away: 'TBD', date: '2026-07-02T19:00:00Z', venue: 'BMO Field, Toronto',             stage: '16avos de Final' },
  { id: 'wc26_r32_12', home: 'TBD', away: 'TBD', date: '2026-07-02T22:00:00Z', venue: 'SoFi Stadium, Los Ángeles',      stage: '16avos de Final' },
  { id: 'wc26_r32_13', home: 'TBD', away: 'TBD', date: '2026-07-03T19:00:00Z', venue: 'Hard Rock Stadium, Miami',       stage: '16avos de Final' },
  { id: 'wc26_r32_14', home: 'TBD', away: 'TBD', date: '2026-07-03T22:00:00Z', venue: 'Arrowhead Stadium, Kansas City', stage: '16avos de Final' },
  { id: 'wc26_r32_15', home: 'TBD', away: 'TBD', date: '2026-07-04T01:00:00Z', venue: 'AT&T Stadium, Dallas',           stage: '16avos de Final' },
  { id: 'wc26_r32_16', home: 'TBD', away: 'TBD', date: '2026-07-04T19:00:00Z', venue: 'BC Place, Vancouver',            stage: '16avos de Final' },

  // ── Octavos de Final ──────────────────────────────────────────────────────
  { id: 'wc26_r16_01', home: 'TBD', away: 'TBD', date: '2026-07-04T22:00:00Z', venue: 'Lincoln Financial Field, Philadelphia', stage: 'Octavos de Final' },
  { id: 'wc26_r16_02', home: 'TBD', away: 'TBD', date: '2026-07-05T01:00:00Z', venue: 'NRG Stadium, Houston',                 stage: 'Octavos de Final' },
  { id: 'wc26_r16_03', home: 'TBD', away: 'TBD', date: '2026-07-05T22:00:00Z', venue: 'MetLife Stadium, Nueva Jersey',        stage: 'Octavos de Final' },
  { id: 'wc26_r16_04', home: 'TBD', away: 'TBD', date: '2026-07-06T01:00:00Z', venue: 'Estadio Azteca, Ciudad de México',     stage: 'Octavos de Final' },
  { id: 'wc26_r16_05', home: 'TBD', away: 'TBD', date: '2026-07-06T22:00:00Z', venue: 'AT&T Stadium, Dallas',                 stage: 'Octavos de Final' },
  { id: 'wc26_r16_06', home: 'TBD', away: 'TBD', date: '2026-07-07T01:00:00Z', venue: 'Lumen Field, Seattle',                 stage: 'Octavos de Final' },
  { id: 'wc26_r16_07', home: 'TBD', away: 'TBD', date: '2026-07-07T22:00:00Z', venue: 'Mercedes-Benz Stadium, Atlanta',       stage: 'Octavos de Final' },
  { id: 'wc26_r16_08', home: 'TBD', away: 'TBD', date: '2026-07-08T01:00:00Z', venue: 'BC Place, Vancouver',                  stage: 'Octavos de Final' },

  // ── Cuartos de Final ──────────────────────────────────────────────────────
  { id: 'wc26_qf_01', home: 'TBD', away: 'TBD', date: '2026-07-09T22:00:00Z', venue: 'Gillette Stadium, Boston',        stage: 'Cuartos de Final' },
  { id: 'wc26_qf_02', home: 'TBD', away: 'TBD', date: '2026-07-10T22:00:00Z', venue: 'SoFi Stadium, Los Ángeles',       stage: 'Cuartos de Final' },
  { id: 'wc26_qf_03', home: 'TBD', away: 'TBD', date: '2026-07-11T22:00:00Z', venue: 'Hard Rock Stadium, Miami',        stage: 'Cuartos de Final' },
  { id: 'wc26_qf_04', home: 'TBD', away: 'TBD', date: '2026-07-12T01:00:00Z', venue: 'Arrowhead Stadium, Kansas City',  stage: 'Cuartos de Final' },

  // ── Semifinales ────────────────────────────────────────────────────────────
  { id: 'wc26_sf_01', home: 'TBD', away: 'TBD', date: '2026-07-14T22:00:00Z', venue: 'AT&T Stadium, Dallas',            stage: 'Semifinal' },
  { id: 'wc26_sf_02', home: 'TBD', away: 'TBD', date: '2026-07-15T22:00:00Z', venue: 'Mercedes-Benz Stadium, Atlanta',  stage: 'Semifinal' },

  // ── Tercer Puesto ──────────────────────────────────────────────────────────
  { id: 'wc26_3rd',   home: 'TBD', away: 'TBD', date: '2026-07-18T22:00:00Z', venue: 'Hard Rock Stadium, Miami',        stage: 'Tercer Puesto' },

  // ── Final ──────────────────────────────────────────────────────────────────
  { id: 'wc26_final', home: 'TBD', away: 'TBD', date: '2026-07-19T21:00:00Z', venue: 'MetLife Stadium, Nueva Jersey',   stage: 'Final' },
];

async function fetchFromAPI() {
  if (!API_KEY) return null;
  try {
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
    const upsert = db.prepare(`
      INSERT INTO matches (external_id, home_team, away_team, home_team_code, away_team_code,
        match_date, venue, stage, status, home_score, away_score, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(external_id) DO UPDATE SET
        status = excluded.status, home_score = excluded.home_score,
        away_score = excluded.away_score, updated_at = datetime('now')
    `);
    const insertMany = db.transaction((matches) => {
      for (const m of matches) {
        const homeName = m.homeTeam?.name || 'TBD';
        const awayName = m.awayTeam?.name || 'TBD';
        upsert.run(String(m.id), homeName, awayName, getTeamCode(homeName), getTeamCode(awayName),
          m.utcDate, m.venue || 'TBD', m.stage || 'Group Stage', m.status || 'TIMED',
          m.score?.fullTime?.home ?? null, m.score?.fullTime?.away ?? null);
      }
    });
    insertMany(apiMatches);
    return { source: 'api', count: apiMatches.length };
  } else {
    // Limpiar fixture viejo e insertar el correcto
    db.prepare(`DELETE FROM matches`).run();
    const insert = db.prepare(`
      INSERT INTO matches (external_id, home_team, away_team, home_team_code, away_team_code,
        match_date, venue, stage, status, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'TIMED', datetime('now'))
      ON CONFLICT(external_id) DO NOTHING
    `);
    const insertMany = db.transaction((fixtures) => {
      for (const f of fixtures) {
        insert.run(f.id, f.home, f.away, getTeamCode(f.home), getTeamCode(f.away),
          f.date, f.venue, f.stage);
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
      UPDATE matches SET status = 'FINISHED', home_score = ?, away_score = ?, updated_at = datetime('now')
      WHERE external_id = ?
    `);
    const updateMany = db.transaction((ms) => {
      for (const m of ms) update.run(m.score?.fullTime?.home ?? 0, m.score?.fullTime?.away ?? 0, String(m.id));
    });
    updateMany(matches);
    return { updated: matches.length };
  } catch (e) {
    return { updated: 0, error: e.message };
  }
}

module.exports = { syncFixtures, updateResults, TEAM_TO_CODE };
