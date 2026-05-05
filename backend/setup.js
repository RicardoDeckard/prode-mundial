#!/usr/bin/env node
// setup.js — Inicialización rápida del entorno

const fs = require('fs');
const path = require('path');

console.log('\n🏆 Prode Mundial 2026 — Setup\n');

// Crear .env si no existe
const envPath = path.join(__dirname, '.env');
const envExample = path.join(__dirname, '.env.example');

if (!fs.existsSync(envPath)) {
  fs.copyFileSync(envExample, envPath);
  console.log('✅ .env creado desde .env.example');
  console.log('   → Editá .env y completá FOOTBALL_API_KEY si querés datos reales');
  console.log('   → Cambiá ADMIN_KEY por una clave segura');
} else {
  console.log('ℹ️  .env ya existe');
}

// Inicializar DB
try {
  const { getDb } = require('./db');
  getDb();
  console.log('✅ Base de datos inicializada');
} catch (e) {
  console.log('⚠️  Error al inicializar DB:', e.message);
}

// Cargar fixtures
async function run() {
  try {
    const { syncFixtures } = require('./fixtures');
    const result = await syncFixtures();
    console.log(`✅ Fixtures cargados: ${result.count} partidos (fuente: ${result.source})`);
    console.log('\n🚀 Todo listo. Ejecutá: npm start\n');
  } catch (e) {
    console.error('Error:', e.message);
  }
}

run();
