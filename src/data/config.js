/* === Constantes nutricionales y objetivos ===
   Exportado como window.NutriConfig para uso en el navegador (sin bundler).
   En Flutter, estos valores irían en una clase Dart. */
;(function(){

const NUT_KEYS = ["e","p","c","f","ca","fe","mg","k","zn","na","leu","lys","thr","trp","val","ile","met","phe","hist","lut","zea","vc"];
const FOOD_FIELDS = ["name","e","p","c","f","ca","fe","mg","k","zn","na","vc"];
const AA_KEYS = ["leu","lys","thr","trp","val","ile","met","phe","hist","lut","zea"];

const aa = {leu:"Leucina",lys:"Lisina",thr:"Treonina",trp:"Triptófano",val:"Valina",ile:"Isoleucina",met:"Metionina",phe:"Fenilalanina",hist:"Histidina"};
const aaTargets = {leu:2500,lys:2000,thr:1000,trp:300,val:1300,ile:950,met:650,phe:1250,hist:600};

let dailyTargets = {e:1800,p:75,f:25,c:230,ca:1000,fe:14,mg:380,k:3500,zn:10,na:2300,lut:10,zea:2,vc:90};

/* Fracción por comida: Desayuno 25%, Almuerzo 40%, Cena 35% */
const slotFractions = [0.25, 0.40, 0.35];
let mealSlotTargets = slotFractions.map(f => {
  let t = {};
  for (let k in dailyTargets) t[k] = dailyTargets[k] * f;
  return t;
});

const goalPresets = {
  "Salud sistémica": {weight: {lut:1,zea:1,vc:1,ca:1,fe:1,mg:1,k:1,zn:1,f:1.2}},
  "Salud ocular": {weight: {lut:1.8,zea:1.8,vc:1.2,f:1,ca:.8,fe:.8,mg:.8,k:.8,zn:.8}},
  "Mantenimiento muscular": {weight: {p:1.6,leu:1.4,lys:1.2,thr:1.1,k:1.1,zn:1.1,f:.9,lut:.7,zea:.7,vc:.7,ca:.7,fe:.8,mg:.8}},
  "Salud cardiovascular": {weight: {f:1.4,k:1.4,na:.7,fe:.9,mg:1.2,ca:.9,lut:.8,zea:.8,vc:1,zn:.8,p:.9,e:.95}}
};

const LIMIT_NUTRIENTS = new Set(["na"]);
const NO_LIMIT_NUTRIENTS = new Set(["vc", "f", "p", "lut", "zea", "k", "mg", "leu", "lys", "thr", "trp", "val", "ile", "met", "phe", "hist"]);

const NUT_TYPES = {};
NUT_KEYS.forEach(k => NUT_TYPES[k] = "REAL");

const NUT_UNITS = {e:"kcal",p:"g",f:"g",c:"g",ca:"mg",fe:"mg",mg:"mg",k:"mg",zn:"mg",na:"mg",lut:"mg",zea:"mg",vc:"mg"};

/* Cronio-aminoácidos: aminoácidos priorizados según el momento del día */
const chronoAA = {
  0: {boost: {leu:1.3, ile:1.3, val:1.2, phe:1.3, lys:1.2}, reason: "mañana: energía y alerta (BCAAs, fenilalanina→dopamina, lisina→carnitina)"},
  1: {boost: {}, reason: "mediodía: equilibrado, sin boost especial"},
  2: {boost: {trp:1.5, hist:1.4, thr:1.2}, reason: "noche: triptófano→melatonina, histidina→histamina, treonina→reparación"}
};

/* Función para actualizar metas dinámicas según perfil de usuario */
function updateProfile(p) {
  if (!p) return;
  // BMR: Mifflin-St Jeor
  let bmr = (10 * (p.weight || 70)) + (6.25 * (p.height || 170)) - (5 * (p.age || 30)) + (p.gender === 'M' ? 5 : -161);
  
  // Actividad
  let acts = { "Sedentario": 1.2, "Ligero": 1.375, "Moderado": 1.55, "Muy Activo": 1.725 };
  let tdee = bmr * (acts[p.activity] || 1.375);
  
  // Ajuste por meta de peso
  let adj = p.weightGoal === 'Perder' ? 0.85 : p.weightGoal === 'Ganar' ? 1.15 : 1.0;
  dailyTargets.e = Math.round(tdee * adj);
  
  // Proteína
  let pFactor = (p.weightGoal === 'Perder' || p.weightGoal === 'Ganar') ? 2.0 : 1.6;
  dailyTargets.p = Math.round((p.weight || 70) * pFactor);
  
  // Estado de Salud (Ajustes)
  if (p.health === "Hipertensión") {
    dailyTargets.na = 1500; // Limitar sodio
    dailyTargets.k = 4000;  // Subir potasio
  } else {
    dailyTargets.na = 2300;
    dailyTargets.k = 3500;
  }
  
  if (p.health === "Diabetes") {
    dailyTargets.f = Math.round((dailyTargets.e / 1000) * 18); // Más fibra
    let calFats = dailyTargets.e * 0.35; // Más grasas saludables
    dailyTargets.f = calFats / 9; // Grasa en gramos (sobreescribe fibra temporal, correccion abajo)
    dailyTargets.f = 35; // Hardcode recomendado alto en fibra
    let fatGrams = (dailyTargets.e * 0.35) / 9;
    dailyTargets.c = (dailyTargets.e - (dailyTargets.p * 4) - (fatGrams * 9)) / 4;
  } else {
    // Macros estándar
    let fatGrams = (dailyTargets.e * 0.25) / 9;
    dailyTargets.c = (dailyTargets.e - (dailyTargets.p * 4) - (fatGrams * 9)) / 4;
  }
  
  // Recalcular slots
  slotFractions.forEach((f, i) => {
    for (let k in dailyTargets) mealSlotTargets[i][k] = dailyTargets[k] * f;
  });
}

window.NutriConfig = {NUT_KEYS,FOOD_FIELDS,AA_KEYS,aa,aaTargets,dailyTargets,slotFractions,mealSlotTargets,goalPresets,LIMIT_NUTRIENTS,NO_LIMIT_NUTRIENTS,NUT_TYPES,NUT_UNITS,chronoAA,updateProfile};
})();