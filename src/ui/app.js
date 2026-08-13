/* === app.js — Controlador UI de NutriIA ===
   Depende de: NutriConfig (data/config.js), baseFoods (data/foods.js),
   regionalFoods (data/regions.js), NutriDB (db/sqlite.js),
   NutriAnalyzer (core/analyzer.js), NutriRecipes (core/recipes.js).

   En Flutter, este archivo se divide en widgets + providers/state management. */
;(function(){
/* --- Referencias a módulos --- */
const { NUT_KEYS, FOOD_FIELDS, AA_KEYS, aa, aaTargets, dailyTargets, slotFractions, mealSlotTargets, goalPresets, LIMIT_NUTRIENTS, NUT_UNITS, chronoAA } = window.NutriConfig;
const { statusOf, statusLimit, unitOf, sumItems, scoreOfSum, badgeStatus } = window.NutriAnalyzer;
const { suggestRecipes: coreSuggestRecipes, redactRecipe } = window.NutriRecipes;
const NutriDB = window.NutriDB;

/* --- Estado en memoria --- */
let currentRegion = "Venezuela";
let userProfile = null;
let customFoods = [];
let regionalExtra = {};
let foods = [];
let meals = [];
let mealSlots = [{name:"Desayuno"},{name:"Almuerzo"},{name:"Cena"}];
let recipes = [];
let activeSlot = 0;
let currentQuantities = [];
let pantry = new Set();
let showOnlyPantry = true;

function buildFoodList() {
  let reg = window.regionalFoods[currentRegion] || [];
  let extra = regionalExtra[currentRegion] || [];
  let seen = new Set(), out = [];
  for (let f of window.baseFoods) { if (!seen.has(f.name)) { seen.add(f.name); out.push(f); } }
  for (let f of reg) { if (!seen.has(f.name)) { seen.add(f.name); out.push(f); } }
  for (let f of extra) { if (!seen.has(f.name)) { seen.add(f.name); out.push(f); } }
  for (let f of customFoods) { if (!seen.has(f.name)) { seen.add(f.name); out.push(f); } }
  return out;
}

/* --- Persistencia (delega a NutriDB) --- */
function persistRegion() { return NutriDB.dbPersistRegion(currentRegion); }
function persistSlots() { return NutriDB.dbPersistSlots(mealSlots); }
async function persistFoods() {
  await NutriDB.dbPersistFoods(customFoods, currentRegion);
  foods = buildFoodList();
  currentQuantities = currentQuantities.concat(new Array(foods.length - currentQuantities.length).fill(0));
}
function persistMeals() { return NutriDB.dbPersistMeals(meals); }
function persistRecipes() { return NutriDB.dbPersistRecipes(recipes); }

/* --- Cargar desde DB --- */
async function reloadFromDB() {
  const data = NutriDB.dbLoadAll();
  currentRegion = data.currentRegion;
  userProfile = data.userProfile;
  if (userProfile) window.NutriConfig.updateProfile(userProfile);
  customFoods = data.customFoods;
  mealSlots = data.mealSlots;
  meals = data.meals;
  recipes = data.recipes;
  foods = buildFoodList();
  currentQuantities = foods.map(() => 0);
  const sel = document.getElementById("regionSel");
  if (sel) sel.value = currentRegion;
  renderAll();
}
function renderAll() {
  initRegionSelector();
  renderMeals(); renderFoods(); renderCustomList(); renderPantry(); renderRecipes(); renderDay();
}

/* --- Modal + toast --- */
let nameDialogResolve = null;
function openNameDialog(title) {
  document.getElementById("namemodaltitle").textContent = title;
  let inp = document.getElementById("namemodalinput");
  inp.value = "";
  document.getElementById("namemodal").classList.add("open");
  setTimeout(() => inp.focus(), 30);
  return new Promise(r => nameDialogResolve = r);
}
function closeNameDialog(ok) {
  document.getElementById("namemodal").classList.remove("open");
  let v = ok ? document.getElementById("namemodalinput").value : "";
  if (nameDialogResolve) nameDialogResolve(v);
  nameDialogResolve = null;
}
let toastTimer = null;
function toast(m) {
  let el = document.getElementById("toast");
  el.textContent = m;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

/* --- Perfil de Usuario --- */
function openProfileModal() {
  if (userProfile) {
    document.getElementById("prof_age").value = userProfile.age || 30;
    document.getElementById("prof_weight").value = userProfile.weight || 70;
    document.getElementById("prof_height").value = userProfile.height || 170;
    document.getElementById("prof_gender").value = userProfile.gender || "M";
    document.getElementById("prof_activity").value = userProfile.activity || "Moderado";
    document.getElementById("prof_goal").value = userProfile.weightGoal || "Mantener";
    document.getElementById("prof_health").value = userProfile.health || "General / Sano";
  }
  document.getElementById("profilemodal").classList.add("open");
}

async function saveProfile() {
  userProfile = {
    age: parseInt(document.getElementById("prof_age").value) || 30,
    weight: parseFloat(document.getElementById("prof_weight").value) || 70,
    height: parseFloat(document.getElementById("prof_height").value) || 170,
    gender: document.getElementById("prof_gender").value,
    activity: document.getElementById("prof_activity").value,
    weightGoal: document.getElementById("prof_goal").value,
    health: document.getElementById("prof_health").value
  };
  await NutriDB.dbPersistProfile(userProfile);
  window.NutriConfig.updateProfile(userProfile);
  document.getElementById("profilemodal").classList.remove("open");
  renderAll();
  toast("Perfil guardado. Metas recalculadas.");
}

/* --- Región --- */
function initRegionSelector() {
  let sel = document.getElementById("regionSel");
  if (!sel) return;
  sel.innerHTML = Object.keys(window.regionalFoods).map(r => `<option ${r===currentRegion?'selected':''}>${r}</option>`).join("");
}
function changeRegion(r) {
  currentRegion = r; persistRegion();
  foods = buildFoodList();
  currentQuantities = foods.map(() => 0);
  document.getElementById("geoBadge").style.display = "none";
  renderFoods(); renderCustomList();
  toast("Región: " + r + " (" + (window.regionalFoods[r]||[]).length + " ingredientes locales)");
}
async function autoDetectRegion() {
  document.getElementById("geoBadge").textContent = "detectando…";
  document.getElementById("geoBadge").style.display = "inline-block";
  try {
    const res = await fetch("https://ipapi.co/json/");
    const d = await res.json();
    let cc = d.country_code;
    let region = window.countryToRegion[cc];
    if (region) {
      currentRegion = region; persistRegion();
      document.getElementById("regionSel").value = region;
      foods = buildFoodList(); currentQuantities = foods.map(()=>0);
      renderFoods(); renderCustomList();
      document.getElementById("geoBadge").textContent = "auto (" + cc + ")";
      toast("Región detectada: " + region);
    } else {
      document.getElementById("geoBadge").style.display = "none";
      toast("No se detectó región; usa el selector.");
    }
  } catch {
    document.getElementById("geoBadge").style.display = "none";
    toast("Geolocalización no disponible; selecciona región.");
  }
}

/* --- Comidas (slots) --- */
const foodsEl = document.getElementById("foods");
const mealsEl = document.getElementById("meals");

function renderMeals() {
  let html = "";
  mealSlots.forEach((m, i) => {
    let count = meals.filter(x => x.slot === i).length;
    html += `<div class="tab ${i===activeSlot?'active':''}" onclick="setSlot(${i})">${m.name} <span class="badge">${count}</span></div>`;
  });
  html += `<div class="tab add" onclick="addSlot()">＋ nueva</div>`;
  mealsEl.innerHTML = html;
  document.getElementById("activeSlotName").textContent = mealSlots[activeSlot].name;
}
function setSlot(i) { activeSlot = i; renderMeals(); }
function addSlot() { openNameDialog("Nombre de la comida:").then(n => { if (n && n.trim()) { mealSlots.push({name:n.trim()}); activeSlot = mealSlots.length-1; persistSlots(); renderMeals(); } }); }

/* --- Alimentos --- */
function toggleShowPantry(on) { showOnlyPantry = on; renderFoods(); }
function suggestPortionFor(i) {
  let t = sumCurrent();
  let target = mealSlotTargets[activeSlot] || mealSlotTargets[0];
  let f = foods[i];
  if (!f) return;
  
  let currentQty = currentQuantities[i] || 0;
  let gapE = Math.max(0, target.e - (t.e - (f.e * currentQty / 100)));
  let gapP = Math.max(0, target.p - (t.p - (f.p * currentQty / 100)));
  
  if (gapE === 0 && gapP === 0) {
    toast("Mínimo ya completado para esta comida.");
    return;
  }
  
  // Calcular cuánto hace falta de este ingrediente para cubrir energía o proteína
  let qtyE = f.e > 0 ? (gapE / f.e) * 100 : Infinity;
  let qtyP = f.p > 0 ? (gapP / f.p) * 100 : Infinity;
  
  // Tomamos el requerimiento MÍNIMO entre los dos para no sobrepasarnos de una macro intentando cubrir otra
  let suggested = Math.min(qtyE, qtyP);
  if (suggested === Infinity || suggested === 0) suggested = 100;
  
  // Aplicar un tope lógico basado en la densidad energética (tipo de alimento)
  let maxCap = 250; 
  if (f.e < 50) maxCap = 120; // Vegetales muy acuosos (acelga, tomate, pimentón)
  else if (f.e > 350) maxCap = 80; // Frutos secos, aceites, quesos curados
  else if (f.e < 200) maxCap = 200; // Huevos, carnes, legumbres cocidas
  
  suggested = Math.min(suggested, maxCap); 
  suggested = Math.round(suggested / 10) * 10; // Redondear a decenas
  if (suggested === 0) suggested = 10;
  
  currentQuantities[i] = suggested;
  renderFoods();
  analyze();
  toast(`Sugerencia: ${suggested}g de ${f.name}`);
}

function autoBalanceMeal() {
  let indices = [];
  currentQuantities.forEach((q, i) => { if (q > 0) indices.push(i); });
  if (!indices.length) { toast("Agrega al menos 1 ingrediente (ej: arroz y pollo) con más de 0g."); return; }
  
  let targetE = mealSlotTargets[activeSlot].e;
  let targetP = mealSlotTargets[activeSlot].p;
  let q = indices.map(i => currentQuantities[i]);
  
  let learningRate = 0.5;
  for (let step = 0; step < 1000; step++) {
    let sumE = 0, sumP = 0;
    indices.forEach((idx, k) => {
      let f = foods[idx];
      sumE += (f.e * q[k] / 100);
      sumP += (f.p * q[k] / 100);
    });
    
    let errE = sumE - targetE;
    let errP = sumP - targetP;
    
    indices.forEach((idx, k) => {
      let f = foods[idx];
      let gradE = errE * (f.e / 100);
      let gradP = errP * (f.p / 100) * 20; 
      
      let maxAllowed = 300;
      if (f.e < 50) maxAllowed = 150; 
      else if (f.e > 300) maxAllowed = 80;
      
      let penalty = q[k] < 10 ? (10 - q[k]) * -10 : (q[k] > maxAllowed ? (q[k] - maxAllowed) * 10 : 0);
      q[k] -= learningRate * (gradE + gradP + penalty) * 0.001;
    });
  }
  
  indices.forEach((idx, k) => {
    currentQuantities[idx] = Math.max(0, Math.round(q[k]/5)*5);
  });
  
  renderFoods();
  analyze();
  toast("✅ Cantidades auto-equilibradas");
}

function getFoodCategory(name) {
  let n = normalize(name);
  if (/espinaca|acelga|tomate|pimenton|cebolla|ajo|zanahoria|brocoli|calabacin|auyama|aji|cilantro|perejil/.test(n)) return {id:"veg", name:"🥬 Vegetales & Hortalizas"};
  if (/huevo|pollo|salmon|atun|queso|yogur|carne|cerdo|pescado|leche/.test(n)) return {id:"pro", name:"🥩 Proteínas & Lácteos"};
  if (/arroz|yuca|platano|avena|pasta|pan|harina|papa|lenteja|caraota|garbanzo|frijol|maiz|arepa/.test(n)) return {id:"carb", name:"🍚 Granos & Tubérculos"};
  if (/aguacate|aceite|almendra|mani|nuez|semilla|mantequilla/.test(n)) return {id:"fat", name:"🥑 Grasas & Semillas"};
  if (/banano|naranja|mango|manzana|fresa|limon|papaya|fruta/.test(n)) return {id:"fru", name:"🍎 Frutas"};
  return {id:"other", name:"🛒 Otros"};
}

function renderFoods() {
  let html = `<div style="margin-bottom:10px"><label style="font-size:13px;cursor:pointer"><input type="checkbox" ${showOnlyPantry?'checked':''} onchange="toggleShowPantry(this.checked)" style="margin-right:6px"> Mostrar solo mi alacena</label></div>`;
  let hasItems = false;
  let groups = {veg:[], pro:[], carb:[], fat:[], fru:[], other:[]};
  let groupNames = {veg:"🥬 Vegetales & Hortalizas", pro:"🥩 Proteínas & Lácteos", carb:"🍚 Granos & Tubérculos", fat:"🥑 Grasas & Semillas", fru:"🍎 Frutas", other:"🛒 Otros"};
  
  foods.forEach((f, i) => {
    if (showOnlyPantry && pantry.size > 0 && !pantry.has(i)) return;
    hasItems = true;
    let cat = getFoodCategory(f.name);
    let itemHtml = `<div class="food"><label>${f.name}</label><div style="display:flex;align-items:center;gap:4px"><button onclick="suggestPortionFor(${i})" title="Sugerir porción ideal" style="background:none;border:none;cursor:pointer;font-size:16px;padding:0 4px">✨</button><input id="q${i}" type="number" min="0" value="${currentQuantities[i]||0}" oninput="setQty(${i},this.value)" style="width:60px"><button onclick="setQty(${i},0);document.getElementById('q${i}').value=0">×</button></div></div>`;
    groups[cat.id].push(itemHtml);
  });
  
  let listHtml = "";
  if (!hasItems && showOnlyPantry) {
    listHtml = `<div class="nodata">No tienes ingredientes en tu alacena. Desmarca la casilla arriba o agrega desde la pestaña Alacena.</div>`;
  } else {
    ["pro","veg","carb","fat","fru","other"].forEach(id => {
      if (groups[id].length > 0) {
        listHtml += `<details class="food-group" open><summary>${groupNames[id]} <span class="fgcount">${groups[id].length}</span></summary>${groups[id].join("")}</details>`;
      }
    });
  }
  foodsEl.innerHTML = html + listHtml;
}
function setQty(i, val) { currentQuantities[i] = +val || 0; analyze(); }
function sumCurrent() { return sumItems(currentQuantities.map((q, i) => ({i, q})), foods); }
function sumDay() { let t = {}; NUT_KEYS.forEach(k => t[k] = 0); meals.forEach(m => NUT_KEYS.forEach(k => t[k] += m.sum[k] || 0)); return t; }

/* --- Buscador con autocomplete + Open Food Facts --- */
let searchSel = -1, searchResults = [];
function normalize(s) { return (s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
function onSearchInput(q) {
  let box = document.getElementById("autocomplete");
  if (!q || q.length < 2) { box.style.display = "none"; searchResults = []; searchSel = -1; return; }
  let nq = normalize(q);
  let local = foods.map((f, i) => ({i, f, src: "local"})).filter(x => normalize(x.f.name).includes(nq));
  searchResults = local.slice(0, 8);
  let html = searchResults.map((r, idx) => `<div class="acitem ${idx===searchSel?'sel':''}" onclick="pickSearch(${idx})" onmousemove="setSearchSel(${idx})"><span>${r.f.name}</span><span class="acsrc">local</span></div>`).join("");
  html += `<div class="acitem addnew" onclick="searchOFF('${q.replace(/'/g,"\\'")}')">🔎 Buscar "${q}" en Open Food Facts…</div>`;
  box.innerHTML = html; box.style.display = "block";
}
function updateSearchSel() { let box = document.getElementById("autocomplete"); Array.from(box.children).forEach((el, i) => el.classList.toggle("sel", i === searchSel)); }
function setSearchSel(idx) { searchSel = idx; updateSearchSel(); }
function onSearchKey(e) {
  let box = document.getElementById("autocomplete");
  if (box.style.display === "none") return;
  if (e.key === "ArrowDown") { e.preventDefault(); searchSel = Math.min(searchResults.length-1, searchSel+1); updateSearchSel(); }
  else if (e.key === "ArrowUp") { e.preventDefault(); searchSel = Math.max(-1, searchSel-1); updateSearchSel(); }
  else if (e.key === "Enter") { e.preventDefault(); if (searchSel >= 0) pickSearch(searchSel); else { let q = document.getElementById("searchBox").value; if (q.length >= 2) searchOFF(q); } }
  else if (e.key === "Escape") { box.style.display = "none"; }
}
function pickSearch(idx) {
  let r = searchResults[idx]; if (!r) return;
  let fIdx = r.i;
  let defaultQ = fIdx < 15 ? 100 : 80;
  currentQuantities[fIdx] = defaultQ;
  renderFoods();
  document.getElementById("searchBox").value = "";
  document.getElementById("autocomplete").style.display = "none";
  searchResults = []; searchSel = -1;
  toast("Agregado: " + r.f.name + " (" + defaultQ + " g)");
  analyze();
}
async function searchOFF(query) {
  let box = document.getElementById("autocomplete");
  box.innerHTML = `<div class="acitem"><span class="loading"></span>Buscando en Open Food Facts…</div>`;
  try {
    let url = "https://world.openfoodfacts.org/cgi/search.pl?search_terms=" + encodeURIComponent(query) + "&search_simple=1&action=process&json=1&page_size=6";
    let res = await fetch(url); let data = await res.json();
    let products = (data.products || []).filter(p => p.product_name && p.nutriments);
    if (!products.length) { box.innerHTML = `<div class="acitem">Sin resultados en OFF.</div>`; return; }
    let offResults = products.map(p => ({name: p.product_name, nut: {
      e: (p.nutriments["energy-kcal_100g"] || p.nutriments.energy_100g || 0),
      p: (p.nutriments.proteins_100g || 0), c: (p.nutriments.carbohydrates_100g || 0), f: (p.nutriments.fiber_100g || 0),
      ca: (p.nutriments.calcium_100g || 0)*1000, fe: (p.nutriments.iron_100g || 0)*1000, mg: (p.nutriments.magnesium_100g || 0)*1000,
      k: (p.nutriments.potassium_100g || 0)*1000, zn: (p.nutriments.zinc_100g || 0)*1000, na: (p.nutriments.sodium_100g || 0)*1000, vc: (p.nutriments["vitamin-c_100g"] || 0)*1000
    }}));
    box.innerHTML = offResults.map((r, idx) => `<div class="acitem" onclick="addFromOFF(${idx})"><span>${r.name}</span><span class="acsrc">OFF · ${Math.round(r.nut.e)} kcal</span></div>`).join("");
    window._offResults = offResults;
  } catch { box.innerHTML = `<div class="acitem">Error de conexión. Agrégalo manualmente abajo.</div>`; }
}
function addFromOFF(idx) {
  let r = window._offResults[idx]; if (!r) return;
  let f = {name: r.name}; ["e","p","c","f","ca","fe","mg","k","zn","na","vc"].forEach(k => f[k] = +(r.nut[k] || 0).toFixed(2));
  AA_KEYS.concat(["lut","zea"]).forEach(k => f[k] = 0);
  customFoods.push(f);
  persistFoods().then(() => {
    let newIdx = foods.findIndex(x => x.name === f.name);
    if (newIdx >= 0) currentQuantities[newIdx] = 80;
    renderFoods(); analyze();
  });
  document.getElementById("searchBox").value = "";
  document.getElementById("autocomplete").style.display = "none";
  searchResults = []; searchSel = -1;
  toast("Agregado de OFF: " + f.name);
}

/* --- Ingredientes personalizados --- */
async function addCustomFood() {
  let name = (document.getElementById("newName").value || "").trim();
  if (!name) { toast("Ponle nombre al ingrediente."); return; }
  let f = {name}; FOOD_FIELDS.slice(1).forEach(k => { let v = parseFloat(document.getElementById("new_" + k).value); f[k] = isNaN(v) ? 0 : v; });
  AA_KEYS.concat(["lut","zea"]).forEach(k => f[k] = 0);
  customFoods.push(f);
  await persistFoods();
  document.getElementById("newName").value = ""; FOOD_FIELDS.slice(1).forEach(k => document.getElementById("new_" + k).value = "");
  renderFoods(); renderCustomList(); toast("Ingrediente agregado: " + name);
}
async function removeCustomFood(i) { customFoods.splice(i, 1); await persistFoods(); renderFoods(); renderCustomList(); }
function renderCustomList() {
  let el = document.getElementById("customlist");
  if (!customFoods.length) { el.innerHTML = `<div class="nodata">Aún sin ingredientes propios. La base + región está disponible.</div>`; return; }
  el.innerHTML = customFoods.map((f, i) => `<div class="customrow"><span class="nm">${f.name}</span><span>${f.e.toFixed(0)}</span><span>${f.p}</span><span>${f.c}</span><span>${f.f}</span><span>${f.ca}</span><span>${f.fe}</span><span>${f.mg}</span><span>${f.k}</span><span>${f.zn}</span><span>${f.na}</span><span>${f.vc}</span><button onclick="removeCustomFood(${i})">×</button></div>`).join("");
}

/* --- Métricas --- */
function metric(name, val, target, unit) {
  let pct = Math.min(100, val/target*100), cls = pct < 55 ? "low" : pct < 80 ? "warn" : "ok";
  return `<div class="metric"><div class="metric-top"><b>${name}</b><span>${val.toFixed(1)} ${unit} · ${Math.round(pct)}%</span></div><div class="bar"><div class="fill ${cls}" style="width:${pct}%"></div></div></div>`;
}
function metricDay(name, val, target, unit) {
  let pct = Math.min(100, val/target*100);
  let map = {Energía:"e",Proteína:"p",Fibra:"f",Calcio:"ca",Hierro:"fe",Magnesio:"mg",Potasio:"k",Zinc:"zn",Sodio:"na",Luteína:"lut",Zeaxantina:"zea","Vitamina C":"vc"};
  let key = map[name] || "";
  let isLimit = LIMIT_NUTRIENTS.has(key);
  let isNoLimit = NO_LIMIT_NUTRIENTS && NO_LIMIT_NUTRIENTS.has(key);
  let st = isLimit ? statusLimit(val, target) : statusOf(key, val, target);
  let cls = st === "low" ? "low" : st === "warn" ? "warn" : st === "over" ? "over" : "ok";
  let extra = isLimit ? (val > target*1.25 ? ` · <span style="color:#b04a4a">exceso</span>` : val > target ? " · cerca del límite" : " · dentro del límite") : (val > target*1.25 ? (isNoLimit ? "" : ` · <span style="color:#b04a4a">exceso</span>`) : "");
  return `<div class="metric"><div class="metric-top"><b>${name}</b><span>${val.toFixed(1)} ${unit} · ${Math.round(pct)}% del objetivo${extra}</span></div><div class="bar"><div class="fill ${cls}" style="width:${pct}%"></div></div></div>`;
}

/* --- Análisis de la comida actual --- */
function analyze() {
  const t = sumCurrent(), kcal = t.e, kj = kcal * 4.184;
  const goal = document.getElementById("goal").value, weights = goalPresets[goal].weight;
  const slotTarget = mealSlotTargets[activeSlot] || mealSlotTargets[0];

  let scoreParts = [];
  const checks = [["p",slotTarget.p],["f",slotTarget.f],["ca",slotTarget.ca],["fe",slotTarget.fe],["mg",slotTarget.mg],["k",slotTarget.k],["zn",slotTarget.zn],["lut",slotTarget.lut],["zea",slotTarget.zea],["vc",slotTarget.vc]];
  checks.forEach(x => { let w = weights[x[0]] || 1; scoreParts.push(Math.min(100, t[x[0]]/x[1]*100) * w); });
  if (goal === "Mantenimiento muscular") Object.keys(aa).forEach(k => scoreParts.push(Math.min(100, t[k]/(aaTargets[k]*slotFractions[activeSlot])*100) * 1.2));
  const score = Math.round(scoreParts.reduce((a, b) => a+b, 0) / scoreParts.length);
  const scoreEl = document.getElementById("score");
  scoreEl.textContent = score + "/100"; scoreEl.className = "score " + (score < 55 ? "low" : score < 80 ? "warn" : "");

  document.getElementById("summary").innerHTML = `<b>${kcal.toFixed(0)} kcal</b> · ${kj.toFixed(0)} kJ · ${t.p.toFixed(1)} g prot · ${t.f.toFixed(1)} g fibra · ${t.c.toFixed(1)} g carb · ${t.na.toFixed(0)} mg sodio`;

  let mgHtml = `<div style="font-size:12.5px;color:#3a4a42;margin-bottom:8px">${mealSlots[activeSlot].name} = ${Math.round(slotFractions[activeSlot]*100)}% del día · objetivo ${slotTarget.e.toFixed(0)} kcal, ${slotTarget.p.toFixed(0)} g prot, ${slotTarget.f.toFixed(0)} g fibra</div>`;
  mgHtml += metric("Energía", kcal, slotTarget.e, "kcal") + metric("Proteína", t.p, slotTarget.p, "g") + metric("Fibra", t.f, slotTarget.f, "g");
  let mealGoalChecks = [["e",slotTarget.e,"Energía"],["p",slotTarget.p,"Proteína"],["f",slotTarget.f,"Fibra"],["ca",slotTarget.ca,"Calcio"],["fe",slotTarget.fe,"Hierro"],["mg",slotTarget.mg,"Magnesio"],["k",slotTarget.k,"Potasio"],["zn",slotTarget.zn,"Zinc"],["lut",slotTarget.lut,"Luteína"],["zea",slotTarget.zea,"Zeaxantina"],["vc",slotTarget.vc,"Vitamina C"]];
  let mealBadges = mealGoalChecks.map(c => { 
    let k = c[0], v = t[k], tg = c[1], isLimit = LIMIT_NUTRIENTS.has(k);
    let st = isLimit ? statusLimit(v, tg) : statusOf(k, v, tg);
    let lbl = isLimit ? (st === "over" ? `Exceso ${c[2]}` : st === "warn" ? `Cerca del límite ${c[2]}` : `OK ${c[2]}`) : (st === "low" ? `Falta ${c[2]}` : st === "warn" ? `Bajo ${c[2]}` : st === "over" ? `Exceso ${c[2]}` : `OK ${c[2]}`);
    return `<div class="badge ${st}">${lbl} · ${Math.round(v/tg*100)}%</div>`; 
  }).join("");
  mgHtml += `<div class="badges">${mealBadges}</div>`;
  document.getElementById("mealgoal").innerHTML = mgHtml;

  document.getElementById("macros").innerHTML = metric("Energía",kcal,slotTarget.e,"kcal")+metric("Proteína",t.p,slotTarget.p,"g")+metric("Fibra",t.f,slotTarget.f,"g")+metric("Carbohidratos",t.c,slotTarget.e*0.5/4,"g");
  let mineralsHtml = metric("Calcio",t.ca,slotTarget.ca,"mg")+metric("Hierro",t.fe,slotTarget.fe,"mg")+metric("Magnesio",t.mg,slotTarget.mg,"mg")+metric("Potasio",t.k,slotTarget.k,"mg")+metric("Zinc",t.zn,slotTarget.zn,"mg")+metric("Sodio",t.na,slotTarget.na,"mg");
  document.getElementById("minerals").innerHTML = `<details class="section-collapse"><summary>🧂 Minerales</summary>${mineralsHtml}</details>`;
  let markersHtml = metric("Luteína",t.lut,slotTarget.lut,"mg")+metric("Zeaxantina",t.zea,slotTarget.zea,"mg")+metric("Vitamina C",t.vc,slotTarget.vc,"mg");
  document.getElementById("markers").innerHTML = `<details class="section-collapse"><summary>🌿 Marcadores clave</summary>${markersHtml}</details>`;
  let ah = ""; Object.keys(aa).forEach(k => ah += metric(aa[k], t[k], aaTargets[k]*slotFractions[activeSlot], "mg"));
  document.getElementById("amino").innerHTML = `<details class="section-collapse"><summary>🧬 Perfil de aminoácidos</summary>${ah}</details>`;

  let totalWeight = currentQuantities.reduce((a, b) => a + (+b||0), 0);
  let satScore = (t.p*1.8 + t.f*3 + Math.min(t.c,100)*.15 + Math.min(totalWeight,700)*.03);
  let sat = Math.min(100, Math.round(satScore));
  let satLabel = sat > 75 ? "Alta" : sat > 52 ? "Moderada" : "Baja";
  document.getElementById("satiety").innerHTML = `<div class="metric"><div class="metric-top"><b>Saciedad estimada</b><span>${sat}/100 · ${satLabel}</span></div><div class="bar"><div class="fill" style="width:${sat}%"></div></div></div><p style="font-size:12.5px;color:#5d6a63">Peso: <b>${totalWeight.toFixed(0)} g</b>. Estimación combinada de volumen, proteína, fibra y energía.</p>`;

  let dayT = sumDay(), sug = [];
  let remaining = {}; NUT_KEYS.forEach(k => remaining[k] = dailyTargets[k] - dayT[k]);
  
  // Sugerencia en vivo para completar la comida actual
  let mealGapE = slotTarget.e - t.e;
  let mealGapP = slotTarget.p - t.p;
  if (mealGapE > 20 || mealGapP > 3) {
    let pantryIdx = pantryFoodIndices();
    let bestFood = null;
    let bestScore = -1;
    for (let i of pantryIdx) {
      let f = foods[i];
      if (currentQuantities[i] > 0) continue; 
      let score = 0;
      if (mealGapP > 3 && f.p > 3) score += f.p * 2;
      else if (mealGapE > 50 && f.e > 30) score += (f.e / 100);
      if (score > bestScore) { bestScore = score; bestFood = f; }
    }
    if (bestFood) {
      let reason = mealGapP > 3 ? "proteína" : "energía";
      sug.push(`💡 <b>Sugerencia en vivo:</b> Te falta ${reason} para el objetivo de esta comida. Prueba agregar <b>${bestFood.name}</b> (usa el botón ✨).`);
    }
  } else if (t.e >= 5) {
    sug.push(`✅ <b>Sugerencia en vivo:</b> Mínimo de la comida alcanzado.`);
  }

  let missingList = [["f","Fibra","🌱"],["ca","Calcio","🦴"],["mg","Magnesio","⚙️"],["k","Potasio","🍌"],["zn","Zinc","🛡️"],["fe","Hierro","🩸"],["lut","Luteína","🥬"],["zea","Zeaxantina","🫑"],["vc","Vitamina C","🍊"],["p","Proteína","🥩"]];
  missingList.forEach(x => { let k = x[0]; if (remaining[k] > 0 && t[k] < remaining[k]*0.6) sug.push(`${x[2]} <b>${x[1]}</b>: aún falta para el día (esta comida aporta ${t[k].toFixed(1)} ${unitOf(k)})`); });
  [["na","Sodio"],["e","Energía"],["p","Proteína"],["c","Carbohidratos"]].forEach(x => { let k = x[0]; if (dayT[k]+t[k] > dailyTargets[k]*1.15) sug.push(`⚠️ <b>${x[1]}</b>: al sumar esta comida se superaría el objetivo diario.`); });
  
  if (!sug.length) sug.push("🟢 Esta comida se ajusta bien al balance del día.");
  document.getElementById("ai").innerHTML = "🤖 <b>NutriIA — análisis de esta comida</b><br>" + sug.map(s => `<div class="suggestion">${s}</div>`).join("");
  renderDay();
}

/* --- Agregar/eliminar comidas --- */
function addMeal() {
  const t = sumCurrent();
  if (t.e < 5) { toast("Agrega al menos un alimento."); return; }
  meals.push({slot: activeSlot, name: mealSlots[activeSlot].name, kcal: t.e, sum: Object.assign({}, t)});
  currentQuantities = foods.map(() => 0); persistMeals(); renderFoods(); renderMeals(); renderDay(); renderRecipes(); analyze();
}
function removeMeal(i) { meals.splice(i, 1); persistMeals(); renderMeals(); renderDay(); renderRecipes(); }

/* --- Render del día --- */
function renderDay() {
  const dayT = sumDay(), kcal = dayT.e, goalKcal = dailyTargets.e;
  const pct = Math.min(100, kcal/goalKcal*100);
  const fillEl = document.getElementById("dayfill");
  fillEl.style.width = pct + "%";
  fillEl.style.background = pct > 115 ? "#b04a4a" : pct > 95 ? "#29965d" : pct < 55 ? "#c96b58" : "#d69b2d";
  document.getElementById("daystats").innerHTML = `<b>${kcal.toFixed(0)} kcal</b> de ${goalKcal} · ${dayT.p.toFixed(0)} g prot · ${dayT.f.toFixed(0)} g fibra · ${meals.length} comida(s)`;

  let listEl = document.getElementById("meallist");
  if (!meals.length) listEl.innerHTML = `<div class="notice">Todavía sin comidas. Arma o sugiere una receta y agrégala.</div>`;
  else listEl.innerHTML = meals.map((m, i) => `<div class="mealitem"><span><span class="name">${m.name}</span> · <span class="kcal">${m.kcal.toFixed(0)} kcal</span></span><button onclick="removeMeal(${i})">Eliminar</button></div>`).join("");

  let balanceEl = document.getElementById("daybalance");
  if (!meals.length) balanceEl.innerHTML = `<small>Aún sin comidas registradas.</small>`;
  else {
    let macrosHtml = [["Energía","e"],["Proteína","p"],["Fibra","f"]].map(x => metricDay(x[0], dayT[x[1]], dailyTargets[x[1]], unitOf(x[1]))).join("");
    let mineralsHtml = [["Calcio","ca"],["Hierro","fe"],["Magnesio","mg"],["Potasio","k"],["Zinc","zn"],["Sodio","na"]].map(x => metricDay(x[0], dayT[x[1]], dailyTargets[x[1]], unitOf(x[1]))).join("");
    let markersHtml = [["Luteína","lut"],["Zeaxantina","zea"],["Vitamina C","vc"]].map(x => metricDay(x[0], dayT[x[1]], dailyTargets[x[1]], unitOf(x[1]))).join("");
    
    let badges = [["e","Energía"],["p","Proteína"],["f","Fibra"],["ca","Calcio"],["fe","Hierro"],["mg","Magnesio"],["k","Potasio"],["zn","Zinc"],["na","Sodio"],["lut","Luteína"],["zea","Zeaxantina"],["vc","Vitamina C"]].map(x => {
      let k = x[0], v = dayT[k], tg = dailyTargets[k], isLimit = LIMIT_NUTRIENTS.has(k), st = isLimit ? statusLimit(v, tg) : statusOf(k, v, tg);
      let lbl = isLimit ? (st === "over" ? `Exceso ${x[1]}` : st === "warn" ? `Cerca del límite ${x[1]}` : `OK ${x[1]}`) : (st === "low" ? `Falta ${x[1]}` : st === "warn" ? `Bajo ${x[1]}` : st === "over" ? `Exceso ${x[1]}` : `OK ${x[1]}`);
      return `<div class="badge ${st}">${lbl} · ${Math.round(v/tg*100)}%</div>`;
    }).join("");
    balanceEl.innerHTML = `${macrosHtml}<details class="section-collapse"><summary>🧂 Minerales</summary>${mineralsHtml}</details><details class="section-collapse"><summary>🌿 Marcadores clave</summary>${markersHtml}</details><div class="badges" style="margin-top:16px">${badges}</div>`;
  }

  let aiEl = document.getElementById("dayai");
  if (!meals.length) aiEl.innerHTML = `<small>Registra comidas para que NutriIA proponga qué priorizar.</small>`;
  else {
    const goal = document.getElementById("goal").value, weights = goalPresets[goal].weight;
    let falta = [], exceso = [];
    let considered = [["e","Energía"],["p","Proteína"],["f","Fibra"],["ca","Calcio"],["fe","Hierro"],["mg","Magnesio"],["k","Potasio"],["zn","Zinc"],["na","Sodio"],["lut","Luteína"],["zea","Zeaxantina"],["vc","Vitamina C"]];
    considered.forEach(x => { let k = x[0], v = dayT[k], tg = dailyTargets[k], r = v/tg, w = weights[k]||1, isLimit = LIMIT_NUTRIENTS.has(k), isNoLimit = NO_LIMIT_NUTRIENTS && NO_LIMIT_NUTRIENTS.has(k);
      if (isLimit) { if (r > 1) exceso.push({k, name: x[1], r}); }
      else { if (r < .8) falta.push({k, name: x[1], r, priority: (1-r)*w, w}); if (r > 1.25 && !isNoLimit) exceso.push({k, name: x[1], r}); }
    });
    Object.keys(aa).forEach(k => { let r = (dayT[k]||0)/aaTargets[k]; if (r < .8) falta.push({k, name: aa[k], r, priority: (1-r)*1.2, w: 1.2, aa: true}); });
    falta.sort((a, b) => b.priority - a.priority);
    let html = "🤖 <b>NutriIA — prioridades para la siguiente comida</b><br>";
    if (exceso.length) html += `<div class="suggestion over"><b>Limitar:</b> ${exceso.map(x => `${x.name} (${Math.round(x.r*100)}%)`).join(", ")}.</div>`;
    if (falta.length) {
      let top = falta.slice(0, 4);
      html += `<div class="suggestion"><b>Priorizar:</b> ${top.map(x => `${x.name} (${Math.round(x.r*100)}%)`).join(", ")}.</div>`;
      let tips = [];
      if (falta.some(x => x.k === "f")) tips.push("🌱 fibra → vegetales, fruta, legumbres");
      if (falta.some(x => x.k === "ca")) tips.push("🦴 calcio → yogur, hojas verdes, lácteos");
      if (falta.some(x => x.k === "mg")) tips.push("⚙️ magnesio → hojas verdes, semillas, frutos secos");
      if (falta.some(x => x.k === "k")) tips.push("🍌 potasio → banano, tomate, tubérculos");
      if (falta.some(x => x.k === "lut")) tips.push("🥬 luteína → espinaca, acelga");
      if (falta.some(x => x.k === "zea")) tips.push("🫑 zeaxantina → pimentón amarillo, huevo");
      if (falta.some(x => x.k === "vc")) tips.push("🍊 vitamina C → pimentón, naranja, tomate");
      if (falta.some(x => x.k === "zn")) tips.push("🛡️ zinc → pollo, huevo, semillas, legumbres");
      if (falta.some(x => x.k === "fe")) tips.push("🩸 hierro → legumbres, huevo, carnes");
      if (falta.some(x => x.k === "p")) tips.push("🥩 proteína → huevo, pollo, legumbres, yogur");
      if (falta.some(x => x.aa)) tips.push("🧬 aminoácidos → combinar legumbres + cereal o proteína completa");
      if (tips.length) html += `<div class="suggestion"><b>De lo que tienes:</b><br>• ${tips.join("<br>• ")}</div>`;
    } else html += `<div class="suggestion">🟢 El balance del día está bien cubierto.</div>`;
    let kcalLeft = dailyTargets.e - dayT.e;
    html += `<div class="notice">Presupuesto restante: ${kcalLeft.toFixed(0)} kcal, ${(dailyTargets.p-dayT.p).toFixed(0)} g prot, ${(dailyTargets.f-dayT.f).toFixed(0)} g fibra.</div>`;
    aiEl.innerHTML = html;
  }
}

/* --- Recetas --- */
/* --- Alacena --- */
function pantryFoodIndices() {
  if (pantry.size === 0) return foods.map((f, i) => i);
  return foods.map((f, i) => i).filter(i => pantry.has(i));
}
function renderPantry() {
  let el = document.getElementById("pantrylist");
  if (!el) return;
  el.innerHTML = foods.map((f, i) => `<label style="display:block;padding:3px 0;font-size:13px;cursor:pointer"><input type="checkbox" id="pantry_${i}" ${pantry.has(i)||pantry.size===0?'checked':''} onchange="togglePantry(${i},this.checked)" style="margin-right:6px">${f.name}</label>`).join("");
}
function togglePantry(i, on) {
  if (pantry.size === 0) { foods.forEach((f, idx) => pantry.add(idx)); }
  if (on) pantry.add(i); else pantry.delete(i);
}
function pantrySelectAll(on) {
  if (on) { pantry.clear(); }
  else { pantry = new Set(); }
  renderPantry();
}

function saveCurrentAsRecipe() {
  let items = []; currentQuantities.forEach((q, i) => { if (q > 0) items.push({i, q}); });
  if (!items.length) { toast("Arma una comida primero."); return; }
  openNameDialog("Nombre de la receta:").then(name => {
    if (!name || !name.trim()) return;
    let sum = sumItems(items, foods);
    recipes.push({name: name.trim(), items, sum, kcal: sum.e, slotIdx: activeSlot, steps: ""});
    persistRecipes(); renderRecipes(); toast("Receta guardada: " + name.trim());
  });
}
function loadRecipe(i) { let r = recipes[i]; currentQuantities = foods.map(()=>0); r.items.forEach(it => { if (foods[it.i]) currentQuantities[it.i] = it.q; }); renderFoods(); analyze(); window.scrollTo({top:0, behavior: "smooth"}); }
function deleteRecipe(i) { recipes.splice(i, 1); persistRecipes(); renderRecipes(); toast("Receta eliminada"); }
function addRecipeToDay(i) { let r = recipes[i]; meals.push({slot: activeSlot, name: r.name, kcal: r.kcal, sum: Object.assign({}, r.sum)}); persistMeals(); renderMeals(); renderDay(); renderRecipes(); analyze(); }

function renderRecipeDetail(s, slotIdx){
  let st = mealSlotTargets[slotIdx] || mealSlotTargets[0];
  let pct = k => Math.min(100, (s[k]||0) / st[k] * 100);
  let ok = k => (s[k]||0) >= st[k] * 0.8;
  let row = (label, k, unit) => { let v = s[k]||0; let p = pct(k); let cls = ok(k) ? "ok" : "warn"; return `<span class="rdetail ${cls}" title="${label}: ${v.toFixed(1)} ${unit} / meta ${st[k].toFixed(0)} ${unit}">${label} <b>${v.toFixed(0)}</b>${unit} <i>${Math.round(p)}%</i></span>` };
  let cBoost = (chronoAA[slotIdx] && chronoAA[slotIdx].boost) || {};
  let aaRow = (label, k) => { let v = s[k]||0; let tg = aaTargets[k] * slotFractions[slotIdx]; let p = Math.min(100, v/tg*100); let cls = v >= tg*0.8 ? "ok" : "warn"; let chrono = cBoost[k] ? ` chrono` : ""; let star = cBoost[k] ? ` ⏰` : ""; return `<span class="rdetail ${cls}${chrono}" title="${label}: ${v.toFixed(0)} mg / meta ${tg.toFixed(0)} mg${cBoost[k]?' · priorizado para esta comida':''}">${label}${star} <b>${v.toFixed(0)}</b>mg <i>${Math.round(p)}%</i></span>` };
  let metCount = 0, totalCount = 0;
  let metList = ["e","p","f","ca","fe","mg","k","zn","lut","zea","vc"];
  metList.forEach(k => { totalCount++; if (ok(k)) metCount++ });
  Object.keys(aa).forEach(k => { totalCount++; if ((s[k]||0) >= aaTargets[k] * slotFractions[slotIdx] * 0.8) metCount++ });
  let chronoHtml = Object.keys(cBoost).length ? `<div class="rchrono">⏰ <b>Cronio-nutrición:</b> ${chronoAA[slotIdx].reason}</div>` : "";
  return `<details class="rdetailwrap">
    <summary style="cursor:pointer;font-weight:700;color:#23834f;font-size:13px;padding:6px 0;user-select:none">Ver desglose nutricional</summary>
    <div style="margin-top:8px">
    <div class="rdetailtitle">⚡ Energía y macros <span style="font-weight:400;color:#9aa8a0">(meta ${Math.round(st.e)} kcal, ${Math.round(st.p)} g prot, ${Math.round(st.f)} g fibra)</span></div>
    <div class="rdetailrow">${row("Energía","e","kcal")}${row("Proteína","p","g")}${row("Fibra","f","g")}${row("Carb","c","g")}</div>
    <div class="rdetailtitle">🧂 Minerales</div>
    <div class="rdetailrow">${row("Calcio","ca","mg")}${row("Hierro","fe","mg")}${row("Magnesio","mg","mg")}${row("Potasio","k","mg")}${row("Zinc","zn","mg")}${row("Sodio","na","mg")}</div>
    <div class="rdetailtitle">🧬 Aminoácidos ${Object.keys(cBoost).length?`<span style="font-weight:400;color:#23834f">⏰ priorizados: ${Object.keys(cBoost).map(k=>aa[k]).join(", ")}</span>`:""}</div>
    <div class="rdetailrow">${Object.keys(aa).map(k => aaRow(aa[k], k)).join("")}</div>
    <div class="rdetailtitle">🌿 Marcadores</div>
    <div class="rdetailrow">${row("Luteína","lut","mg")}${row("Zeaxantina","zea","mg")}${row("Vit.C","vc","mg")}</div>
    ${chronoHtml}
    <div class="rmetbar"><div class="rmetfill" style="width:${Math.round(metCount/totalCount*100)}%"></div></div>
    <div class="rmettxt"><b class="${metCount/totalCount>=0.8?'ok':'warn'}">${metCount}/${totalCount}</b> mínimos cumplidos (${Math.round(metCount/totalCount*100)}%)</div>
    </div>
  </details>`;
}

function getRecipeVisual(namesStr) {
  let s = namesStr.toLowerCase();
  let emoji1 = "🍲", emoji2 = "";
  if (s.includes("huevo")) { emoji1 = "🍳"; emoji2 = s.includes("espinaca")?"🥬":s.includes("tomate")?"🍅":"🥚"; }
  else if (s.includes("pollo")) { emoji1 = "🍗"; emoji2 = "🥗"; }
  else if (s.includes("salmón") || s.includes("atún") || s.includes("caballa") || s.includes("pescado")) { emoji1 = "🐟"; emoji2 = "🍋"; }
  else if (s.includes("carne") || s.includes("bistec")) { emoji1 = "🥩"; }
  else if (s.includes("arroz") || s.includes("quinoa")) { emoji1 = "🍚"; }
  else if (s.includes("pasta")) { emoji1 = "🍝"; }
  else if (s.includes("caraota") || s.includes("lenteja") || s.includes("frijol") || s.includes("garbanzo")) { emoji1 = "🍛"; emoji2 = "🌿"; }
  else if (s.includes("aguacate")) { emoji1 = "🥑"; emoji2 = "🥗"; }
  else if (s.includes("queso") || s.includes("yogur")) { emoji1 = "🧀"; emoji2 = s.includes("fruta")||s.includes("banano")?"🍓":""; }
  else if (s.includes("banano") || s.includes("naranja") || s.includes("mango")) { emoji1 = "🍌"; emoji2 = "🍎"; }
  else if (s.includes("espinaca") || s.includes("acelga") || s.includes("pimentón") || s.includes("tomate")) { emoji1 = "🥗"; emoji2 = "🍅"; }
  else if (s.includes("yuca") || s.includes("papa") || s.includes("plátano")) { emoji1 = "🍠"; }
  let hash = 0; for(let i=0; i<namesStr.length; i++) hash = namesStr.charCodeAt(i) + ((hash << 5) - hash);
  let colors = [["#ffecd2", "#fcb69f"], ["#cfd9df", "#e2ebf0"], ["#fbc2eb", "#a6c1ee"], ["#fdcbf1", "#e6dee9"], ["#a1c4fd", "#c2e9fb"], ["#d4fc79", "#96e6a1"], ["#84fab0", "#8fd3f4"], ["#fccb90", "#d57eeb"], ["#e0c3fc", "#8ec5fc"]];
  let grad = colors[Math.abs(hash) % colors.length];
  return `<div class="rvisual" style="background:linear-gradient(135deg, ${grad[0]}, ${grad[1]})"><span>${emoji1}</span><span>${emoji2}</span></div>`;
}

function renderSuggestedCard(c) {
  let visualHtml = getRecipeVisual(c.names);
  let missingHtml = c.missingIngredients && c.missingIngredients.length > 0 
    ? `<div style="margin:8px 0;padding:6px 10px;background:#fbe8e6;color:#b04a4a;border-radius:6px;font-size:12px;font-weight:700">🛒 Falta comprar: ${c.missingIngredients.join(", ")}</div>` 
    : "";
  return `<div class="recipeitem suggested">
    <span class="rfrac">${c.slotName}</span>
    ${visualHtml}
    <div class="rcontent">
      <div class="rhead"><span class="rname">${c.name}</span><span class="rscore">${c.score}/100</span></div>
      <div class="ring">${c.names}</div>
      <div class="ring"><b>${Math.round(c.sum.e)} kcal</b> · ${(c.sum.p||0).toFixed(1)} g prot · ${(c.sum.f||0).toFixed(1)} g fibra · ${(c.sum.c||0).toFixed(1)} g carb · ${(c.sum.na||0).toFixed(0)} mg sodio</div>
      ${missingHtml}
      <div class="rsteps">${c.steps}</div>
      ${renderRecipeDetail(c.sum, c.slotIdx)}
      <div class="raction">
        <button onclick="loadSuggested('${c.label}')">Cargar y editar</button>
        <button onclick="saveSuggested('${c.label}','${c.name.replace(/'/g,"\\'")}')">Guardar receta</button>
        <button onclick="addSuggestedToDay('${c.label}','${c.name.replace(/'/g,"\\'")}')">Agregar al día</button>
      </div>
    </div>
  </div>`;
}

function renderRecipeGroup(results, title) {
  if (!results || !results.length) return "";
  return `<div style="margin:12px 0 4px;font-weight:700;font-size:14px;color:#23834f">${title}</div>
          <div class="recipe-carousel">${results.map(c => renderSuggestedCard(c)).join("")}</div>`;
}

function suggestRecipes() {
  const goal = document.getElementById("goal").value;
  const dayT = sumDay();
  const pantryIdx = pantryFoodIndices();
  const result = coreSuggestRecipes(foods, dayT, activeSlot, goal, pantryIdx);
  let el = document.getElementById("suggested");
  if (result.empty) { el.innerHTML = `<div class="nodata">${result.reason}</div>`; return; }
  
  let perfect = result.results.filter(c => !c.missingIngredients || c.missingIngredients.length === 0);
  let missing = result.results.filter(c => c.missingIngredients && c.missingIngredients.length > 0);
  
  let html = `<div style="font-size:12px;color:#627168;margin-bottom:8px">Sugerencias para ${result.slotName} (${Math.round(slotFractions[activeSlot]*100)}% del día · ~${Math.round(result.slotTarget.e)} kcal):</div>`;
  html += renderRecipeGroup(perfect, "✅ Con tu alacena");
  html += renderRecipeGroup(missing, "🛒 Para explorar (requiere compras)");
  el.innerHTML = html;
}

function suggestFullDay() {
  let el = document.getElementById("suggested");
  const goal = document.getElementById("goal").value;
  const pantryIdx = pantryFoodIndices();
  let html = `<div style="font-size:12px;color:#627168;margin-bottom:10px">📅 Menú completo sugerido:</div>`;
  let anySuccess = false;
  let runningDayT = {...sumDay()};
  for (let s = 0; s < 3; s++) {
    let r = coreSuggestRecipes(foods, {...runningDayT}, s, goal, pantryIdx);
    let slotName = mealSlots[s] ? mealSlots[s].name : ["Desayuno","Almuerzo","Cena"][s];
    if (r.empty) {
      html += `<div style="margin:10px 0 4px;font-weight:700;font-size:14px;color:#23834f">${slotName}</div><div class="nodata">${r.reason}</div>`;
      continue;
    }
    anySuccess = true;
    let best = r.results[0];
    NUT_KEYS.forEach(k => runningDayT[k] = (runningDayT[k]||0) + (best.sum[k]||0));
    
    let perfect = r.results.filter(c => !c.missingIngredients || c.missingIngredients.length === 0);
    let missing = r.results.filter(c => c.missingIngredients && c.missingIngredients.length > 0);
    
    html += `<div style="margin:16px 0 4px;font-weight:800;font-size:15px;color:#18231d">${slotName} · ${Math.round(slotFractions[s]*100)}% del día</div>`;
    html += renderRecipeGroup(perfect, "✅ Con tu alacena");
    html += renderRecipeGroup(missing, "🛒 Para explorar");
  }
  if (!anySuccess) html = `<div class="nodata">No se pudo generar un menú.</div>`;
  el.innerHTML = html;
}

function parseItems(label) { return label.split(",").map(p => { let [i, q] = p.split(":"); return {i: +i, q: +q}; }); }
function loadSuggested(label) { currentQuantities = foods.map(()=>0); parseItems(label).forEach(it => { currentQuantities[it.i] = it.q; }); renderFoods(); analyze(); window.scrollTo({top:0, behavior: "smooth"}); }
function saveSuggested(label, redName) {
  let items = parseItems(label);
  openNameDialog("Nombre de la receta:").then(name => {
    if (!name || !name.trim()) return;
    let sum = sumItems(items, foods);
    recipes.push({name: name.trim(), items, sum, kcal: sum.e, slotIdx: activeSlot, steps: ""});
    persistRecipes(); renderRecipes(); toast("Receta guardada: " + name.trim());
  });
}
function addSuggestedToDay(label, redName) {
  let items = parseItems(label), sum = sumItems(items, foods);
  meals.push({slot: activeSlot, name: redName, kcal: sum.e, sum: Object.assign({}, sum)});
  persistMeals(); renderMeals(); renderDay(); renderRecipes(); analyze();
  toast("Agregada al día: " + redName);
}

function renderRecipes() {
  let el = document.getElementById("savedrecipes");
  if (!recipes.length) { el.innerHTML = `<div class="nodata">Aún no has guardado recetas.</div>`; return; }
  el.innerHTML = recipes.map((r, i) => {
    let names = r.items.map(it => `${foods[it.i] ? foods[it.i].name : '?'} (${it.q}g)`).join(" · ");
    const goal = document.getElementById("goal").value;
    let sc = scoreOfSum(r.sum, sumDay(), r.slotIdx || 0, goal);
    let slotName = mealSlots[r.slotIdx] ? mealSlots[r.slotIdx].name : "—";
    let sIdx = r.slotIdx || 0;
    return `<div class="recipeitem">
      <div class="rhead"><span class="rname">${r.name}</span><span class="rscore">${sc}/100</span><span class="rfrac">${slotName}</span></div>
      <div class="ring">${names}</div>
      <div class="ring"><b>${Math.round(r.kcal)} kcal</b> · ${r.sum.p.toFixed(1)} g prot · ${r.sum.f.toFixed(1)} g fibra · ${r.sum.c.toFixed(1)} g carb · ${r.sum.na.toFixed(0)} mg sodio</div>
      ${r.steps ? `<div class="rsteps">${r.steps}</div>` : ""}
      ${renderRecipeDetail(r.sum, sIdx)}
      <div class="raction">
        <button onclick="loadRecipe(${i})">Cargar</button>
        <button onclick="addRecipeToDay(${i})">Agregar al día</button>
        <button class="dl" onclick="deleteRecipe(${i})">Eliminar</button>
      </div>
    </div>`;
  }).join("");
}

/* --- Exportar/importar SQLite --- */
async function exportSQLite() { await NutriDB.exportSQLite(); toast("Base exportada: nutriia.sqlite"); }
async function importSQLite(file) { await NutriDB.importSQLite(file); await reloadFromDB(); toast("Base importada correctamente"); }

/* --- Init --- */
(async () => {
  initRegionSelector();
  renderMeals(); renderFoods(); renderCustomList(); renderRecipes(); renderDay();
  try {
    await NutriDB.initDB();
    await reloadFromDB();
    autoDetectRegion();
  } catch (e) {
    toast("Error al cargar SQLite: " + e.message);
    console.error(e);
  }
})();

/* --- Exponer funciones para onclick inline --- */
Object.assign(window, {
  analyze, addMeal, removeMeal, saveCurrentAsRecipe, loadRecipe, deleteRecipe, addRecipeToDay,
  suggestRecipes, suggestFullDay, loadSuggested, saveSuggested, addSuggestedToDay,
  addCustomFood, removeCustomFood, exportSQLite, importSQLite,
  openNameDialog, closeNameDialog, toast, openProfileModal, saveProfile,
  setSlot, addSlot, changeRegion, setQty, toggleShowPantry, suggestPortionFor,
  onSearchInput, onSearchKey, pickSearch, searchOFF, addFromOFF, updateSearchSel, setSearchSel,
  togglePantry, pantrySelectAll
});
})();