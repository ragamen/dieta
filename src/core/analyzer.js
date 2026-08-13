/* === Lógica de análisis nutricional ===
   Funciones puras sin dependencias del DOM. Portables a Dart. */
;(function(){
const { NUT_KEYS, aa, aaTargets, dailyTargets, slotFractions, mealSlotTargets, goalPresets, LIMIT_NUTRIENTS, NO_LIMIT_NUTRIENTS, NUT_UNITS } = window.NutriConfig;

function statusOf(k, v, tg) {
  let r = v / tg;
  if (r < 0.55) return "low";
  if (r < 0.8) return "warn";
  if (r > 1.25) {
    if (NO_LIMIT_NUTRIENTS && NO_LIMIT_NUTRIENTS.has(k)) return "ok";
    return "over";
  }
  return "ok";
}
function statusLimit(v, tg) {
  let r = v / tg;
  if (r > 1.25) return "over";
  if (r > 1) return "warn";
  return "ok";
}

function unitOf(k) { return NUT_UNITS[k] || "mg"; }

/* Suma nutrientes de una lista de items [{i:idx, q:gramos}] dados los foods */
function sumItems(items, foods) {
  let t = {};
  NUT_KEYS.forEach(k => t[k] = 0);
  items.forEach(it => {
    let f = foods[it.i];
    if (!f) return;
    NUT_KEYS.forEach(k => t[k] += (f[k] || 0) * it.q / 100);
  });
  return t;
}

/* Score de una comida según el objetivo del día y la fracción por slot */
function scoreOfSum(t, dayT, slotIdx, goal) {
  const weights = goalPresets[goal].weight;
  const slotTarget = mealSlotTargets[slotIdx];
  let parts = [];
  const checks = [["p",slotTarget.p],["f",slotTarget.f],["ca",slotTarget.ca],["fe",slotTarget.fe],["mg",slotTarget.mg],["k",slotTarget.k],["zn",slotTarget.zn],["lut",slotTarget.lut],["zea",slotTarget.zea],["vc",slotTarget.vc]];
  checks.forEach(x => {
    let need = Math.max(0, dailyTargets[x[0]] - (dayT[x[0]] || 0));
    let val = t[x[0]] || 0;
    let ref = Math.min(x[1], need > 0 ? need : x[1]);
    let w = weights[x[0]] || 1;
    parts.push(Math.min(100, val / ref * 100) * w);
  });
  if (goal === "Mantenimiento muscular") {
    Object.keys(aa).forEach(k => parts.push(Math.min(100, (t[k] || 0) / (aaTargets[k] * slotFractions[slotIdx]) * 100) * 1.2));
  }
  return Math.round(parts.reduce((a, b) => a + b, 0) / parts.length);
}

/* Badge status para un nutriente dado */
function badgeStatus(k, v, tg) {
  let isLimit = LIMIT_NUTRIENTS.has(k);
  let st = isLimit ? statusLimit(v, tg) : statusOf(k, v, tg);
  let lbl;
  if (isLimit) {
    lbl = st === "over" ? `Exceso` : st === "warn" ? `Cerca del límite` : `OK`;
  } else {
    lbl = st === "low" ? `Falta` : st === "warn" ? `Bajo` : st === "over" ? `Exceso` : `OK`;
  }
  return { st, lbl, pct: Math.round(v / tg * 100) };
}

window.NutriAnalyzer = { statusOf, statusLimit, unitOf, sumItems, scoreOfSum, badgeStatus };
})();