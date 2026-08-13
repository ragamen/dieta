/* === Motor de recetas + redacción ===
   Genera combinaciones de ingredientes que cubren carencias del día,
   redacta un nombre y pasos. Portable a Dart. */
;(function(){
const { NUT_KEYS, aa, aaTargets, dailyTargets, slotFractions, mealSlotTargets, goalPresets, LIMIT_NUTRIENTS, chronoAA } = window.NutriConfig;
const { sumItems, scoreOfSum } = window.NutriAnalyzer;

function chronoBoost(slotIdx, k) {
  let c = chronoAA[slotIdx];
  if (!c || !c.boost) return 1;
  return c.boost[k] || 1;
}

/* Redacta un nombre + pasos para la receta sugerida */
function redactRecipe(items, sum, slotIdx, slotName, foods) {
  let names = items.map(x => foods[x.i].name);
  let baseName = names.slice(0, 2).join(" con ") + (names.length > 2 ? ` y ${names.length - 2} más` : "");
  let prefixes = { 0: "Desayuno de ", 1: "", 2: "Cena de " };
  let recipeName = (prefixes[slotIdx] || "") + baseName;
  let steps = [];
  let vegs = names.filter(n => /acelga|espinaca|tomate|piment|cebolla|ajo|auyama|nopal|coliflor|berenjena|cilantro|ají|chile|daikon|shitake/i.test(n));
  let proteins = names.filter(n => /huevo|pollo|salmón|atún|caballa|queso|tofu|yogur|lentej|caraota|frijol|garbanzo|edamame|paner|jamón/i.test(n));
  let carbs = names.filter(n => /arroz|yuca|plátano|tortilla|pan |quinoa|banano|naranja|mango|higos|mandioca|papelón|acai|cupuaçu/i.test(n));
  let fats = names.filter(n => /aguacate|aceite|aceituna|ghee|almendras|sésamo|castaña/i.test(n));
  let spices = names.filter(n => /cúrcuma|cardamomo|té verde|cilantro|ajo|ají|chile/i.test(n));
  if (proteins.length) steps.push(`1. Preparar ${proteins.join(", ")}: cocinar, hornear o saltear según corresponda.`);
  if (vegs.length) steps.push(`2. Lavar y cortar ${vegs.join(", ")}. Saltear con poca grasa o al vapor para conservar nutrientes.`);
  if (carbs.length) steps.push(`3. Cocinar ${carbs.join(", ")} (al dente si es arroz/pasta; crudo si es fruta).`);
  if (fats.length) steps.push(`4. Incorporar ${fats.join(", ")} como fuente de grasa saludable.`);
  if (spices.length) steps.push(`5. Sazonar al final con ${spices.join(", ")} para no perder aroma ni fitoquímicos.`);
  if (!steps.length) steps.push("1. Combinar los ingredientes. 2. Ajustar porción al objetivo de la comida.");
  steps.push(`6. Servir. Objetivo de ${slotName}: ~${Math.round(mealSlotTargets[slotIdx].e)} kcal, ${Math.round(mealSlotTargets[slotIdx].p)} g prot, ${Math.round(mealSlotTargets[slotIdx].f)} g fibra.`);
  return { name: recipeName, steps: steps.join("\n") };
}

/* Genera sugerencias de recetas para el slot indicado, usando solo los ingredientes de la alacena */
function suggestRecipes(foods, dayT, slotIdx, goal, pantryIndices) {
  let slotTarget = mealSlotTargets[slotIdx];
  let kcalLeft = Math.max(0, dailyTargets.e - dayT.e);
  let slotName = ["Desayuno", "Almuerzo", "Cena"][slotIdx] || "Comida";
  if (kcalLeft < 80) return { empty: true, reason: "El día ya está cerca del objetivo.", slotName };

  const weights = goalPresets[goal].weight;
  let falta = [];
  Object.keys(dailyTargets).forEach(k => {
    if (LIMIT_NUTRIENTS.has(k)) return;
    let r = dayT[k] / dailyTargets[k];
    if (r < 0.8) falta.push({ k, w: weights[k] || 1, r });
  });
  Object.keys(aa).forEach(k => {
    let r = (dayT[k] || 0) / aaTargets[k];
    if (r < 0.8) falta.push({ k, w: 1.2, r, aa: true });
  });
  if (!falta.length) return { empty: true, reason: "No hay carencias prioritarias hoy.", slotName };

  // Buscar en todos los alimentos, pero penalizaremos los que no estén en la alacena
  let pantrySet = new Set(pantryIndices || foods.map((f,i) => i));
  let allIndices = foods.map((f, i) => i);
  let candidates = allIndices.map(i => ({ i, f: foods[i], qty: 90 })).filter(x => {
    return falta.some(n => {
      let target = n.aa ? aaTargets[n.k] : dailyTargets[n.k];
      return (x.f[n.k] || 0) * 0.9 >= target * 0.05; // Debe aportar al menos 5% de la necesidad diaria
    });
  });
  if (candidates.length < 2) return { empty: true, reason: "No hay suficientes ingredientes que cubran las carencias.", slotName };
  let combos = [];
  function combine(start, acc) {
    if (acc.length >= 2 && acc.length <= 4) combos.push(acc.slice());
    if (acc.length >= 4) return;
    for (let j = start; j < candidates.length; j++) { acc.push(candidates[j]); combine(j + 1, acc); acc.pop(); }
  }
  combine(0, []);
  if (combos.length > 5000) combos = combos.slice(0, 5000);

  let scored = combos.map(c => {
    let items = c.map(x => ({ i: x.i, q: x.qty }));
    let s = sumItems(items, foods);
    if (s.e > slotTarget.e * 1.4) return null;
    let cover = 0;
    falta.forEach(n => {
      let v = s[n.k] || 0;
      let need = Math.max(0, dailyTargets[n.k] - dayT[n.k]);
      if (n.aa) need = Math.max(0, aaTargets[n.k] - (dayT[n.k] || 0));
      cover += Math.min(1, need > 0 ? v / need : 0) * n.w * chronoBoost(slotIdx, n.k);
    });
    let satScore = (s.p || 0) * 1.8 + (s.f || 0) * 3;
    let chronoScore = 0;
    let cBoost = (chronoAA[slotIdx] && chronoAA[slotIdx].boost) || {};
    Object.keys(cBoost).forEach(k => { chronoScore += (s[k] || 0) / aaTargets[k] * cBoost[k] * 0.5; });
    let kcalPenalty = s.e > slotTarget.e ? (s.e - slotTarget.e) / slotTarget.e * 0.3 : 0;
    let div = items.length;
    let missing = items.filter(x => !pantrySet.has(x.i));
    let missingPenalty = missing.length * 10; // Penaliza recetas que requieren muchas compras
    let score = cover * 10 + div * 0.4 + satScore * 0.05 + chronoScore - kcalPenalty - missingPenalty;
    return { items, score, s, missing };
  }).filter(Boolean);
  scored.sort((a, b) => b.score - a.score);

  let seen = new Set(), top = [];
  for (let c of scored) {
    let key = c.items.map(x => x.i).sort().join(",");
    if (seen.has(key)) continue;
    seen.add(key);
    top.push(c);
    if (top.length >= 10) break;
  }
  if (!top.length) return { empty: true, reason: "No se encontró combinación de ingredientes." };

  let results = top.map(c => {
    let red = redactRecipe(c.items, c.s, slotIdx, slotName, foods);
    let sc = scoreOfSum(c.s, dayT, slotIdx, goal);
    let names = c.items.map(x => `${foods[x.i].name} (${x.q}g)`).join(" · ");
    let label = c.items.map(x => `${x.i}:${x.q}`).join(",");
    let missingIngredients = c.missing.map(x => foods[x.i].name);
    return { name: red.name, steps: red.steps, score: sc, items: c.items, sum: c.s, names, label, slotName, slotIdx, missingIngredients };
  });
  return { empty: false, slotName, slotTarget, results };
}

window.NutriRecipes = { suggestRecipes, redactRecipe };
})();