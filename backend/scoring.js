// scoring.js — Lógica de puntaje del prode

/**
 * REGLAS:
 * - Resultado exacto (goles local Y visitante correctos): 4 pts (3 base + 1 extra)
 * - Solo acierta ganador o empate: 3 pts
 * - Acierta campeón: +3 pts adicionales
 * - Sin acierto: 0 pts
 */

function calcMatchPoints(prediction, result) {
  // No hay resultado real aún
  if (result.home_score === null || result.away_score === null) return 0;

  const predHome = prediction.home_score;
  const predAway = prediction.away_score;
  const realHome = result.home_score;
  const realAway = result.away_score;

  // Resultado exacto → 4 puntos
  if (predHome === realHome && predAway === realAway) return 4;

  // Determinar ganador real y predicho
  const realWinner = getWinner(realHome, realAway);
  const predWinner = getWinner(predHome, predAway);

  // Solo acierta ganador o empate → 3 puntos
  if (realWinner === predWinner) return 3;

  return 0;
}

function getWinner(home, away) {
  if (home > away) return 'home';
  if (away > home) return 'away';
  return 'draw';
}

function calcChampionPoints(prediction, actualChampion) {
  if (!actualChampion) return 0;
  return prediction.team === actualChampion ? 3 : 0;
}

module.exports = { calcMatchPoints, calcChampionPoints };
