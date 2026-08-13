/* === Capa de persistencia con SQLite (sql.js / WASM) + IndexedDB ===
   Esquema portable a Flutter (sqflite): tables ingredients, meals, recipes, meta.
   La base se guarda como blob en IndexedDB entre sesiones.

   En Flutter, esta clase se reemplaza por un DatabaseHelper con sqflite,
   usando el mismo esquema SQL. */
;(function(){
const { NUT_KEYS, NUT_TYPES } = window.NutriConfig;

const IDB_NAME = "nutriia.sqlite";
const IDB_STORE = "db";
const IDB_KEY = "nutriia.db";

let SQL_DB = null;
let dbReady = false;
let dbReadyPromise = null;

function openIDB() {
  return new Promise((res, rej) => {
    let r = indexedDB.open(IDB_NAME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(IDB_STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
function idbGet(db, key) {
  return new Promise((res, rej) => {
    let tx = db.transaction(IDB_STORE, "readonly").objectStore(IDB_STORE).get(key);
    tx.onsuccess = () => res(tx.result);
    tx.onerror = () => rej(tx.error);
  });
}
function idbPut(db, key, val) {
  return new Promise((res, rej) => {
    let tx = db.transaction(IDB_STORE, "readwrite").objectStore(IDB_STORE).put(val, key);
    tx.onsuccess = () => res();
    tx.onerror = () => rej(tx.error);
  });
}

function createSchema(db) {
  db.run(`CREATE TABLE IF NOT EXISTS ingredients(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    source TEXT NOT NULL,
    region TEXT,
    ${NUT_KEYS.map(c => c + " " + NUT_TYPES[c]).join(", ")}
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS meals(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slot INTEGER NOT NULL,
    name TEXT NOT NULL,
    kcal REAL NOT NULL,
    created TEXT NOT NULL,
    ${NUT_KEYS.map(c => c + " " + NUT_TYPES[c]).join(", ")}
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS recipes(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slot_idx INTEGER NOT NULL,
    kcal REAL NOT NULL,
    steps TEXT,
    items TEXT NOT NULL,
    ${NUT_KEYS.map(c => c + " " + NUT_TYPES[c]).join(", ")}
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS meal_slots(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    pos INTEGER NOT NULL
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS meta(
    key TEXT PRIMARY KEY,
    value TEXT
  )`);
}

function dbAll(db, sql, params = []) {
  let st = db.prepare(sql);
  if (params.length) st.bind(params);
  let rows = [];
  while (st.step()) rows.push(st.getAsObject());
  st.free();
  return rows;
}
function dbRun(db, sql, params = []) { db.run(sql, params); }

function seedBase(db) {
  let n = dbAll(db, "SELECT COUNT(*) c FROM ingredients")[0].c;
  if (n > 0) return;
  for (let f of window.baseFoods) {
    let cols = ["name","source","region"].concat(NUT_KEYS);
    let vals = [f.name, "base", "global"].concat(NUT_KEYS.map(k => f[k] || 0));
    db.run(`INSERT INTO ingredients(${cols.join(",")}) VALUES(${cols.map(()=>"?").join(",")})`, vals);
  }
}
function seedSlots(db) {
  let n = dbAll(db, "SELECT COUNT(*) c FROM meal_slots")[0].c;
  if (n > 0) return;
  db.run("INSERT INTO meal_slots(name,pos) VALUES('Desayuno',0)");
  db.run("INSERT INTO meal_slots(name,pos) VALUES('Almuerzo',1)");
  db.run("INSERT INTO meal_slots(name,pos) VALUES('Cena',2)");
}

async function initDB() {
  if (dbReadyPromise) return dbReadyPromise;
  dbReadyPromise = (async () => {
    if (!window.initSqlJs) {
      await new Promise((res, rej) => {
        let s = document.createElement("script");
        s.src = "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/sql-wasm.js";
        s.onload = res;
        s.onerror = () => rej(new Error("No se pudo cargar sql.js"));
        document.head.appendChild(s);
      });
    }
    const SQL = await window.initSqlJs({ locateFile: f => "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/" + f });
    let idb = await openIDB();
    let blob = await idbGet(idb, IDB_KEY);
    SQL_DB = blob ? new SQL.Database(new Uint8Array(blob)) : new SQL.Database();
    createSchema(SQL_DB);
    seedBase(SQL_DB);
    seedSlots(SQL_DB);
    await persistDB();
    dbReady = true;
  })();
  return dbReadyPromise;
}

async function persistDB() {
  if (!SQL_DB) return;
  let data = SQL_DB.export();
  let idb = await openIDB();
  await idbPut(idb, IDB_KEY, data);
}

/* Funciones de persistencia */
async function dbPersistRegion(region) {
  dbRun(SQL_DB, "INSERT OR REPLACE INTO meta(key,value) VALUES('region',?)", [region]);
  await persistDB();
}
async function dbPersistProfile(profile) {
  dbRun(SQL_DB, "INSERT OR REPLACE INTO meta(key,value) VALUES('profile',?)", [JSON.stringify(profile)]);
  await persistDB();
}
async function dbPersistSlots(mealSlots) {
  dbRun(SQL_DB, "DELETE FROM meal_slots");
  mealSlots.forEach((s, i) => dbRun(SQL_DB, "INSERT INTO meal_slots(name,pos) VALUES(?,?)", [s.name, i]));
  await persistDB();
}
async function dbPersistFoods(customFoods, region) {
  dbRun(SQL_DB, "DELETE FROM ingredients WHERE source='custom'");
  for (let f of customFoods) {
    let cols = ["name","source","region"].concat(NUT_KEYS);
    let vals = [f.name, "custom", region].concat(NUT_KEYS.map(k => f[k] || 0));
    dbRun(SQL_DB, `INSERT OR IGNORE INTO ingredients(${cols.join(",")}) VALUES(${cols.map(()=>"?").join(",")})`, vals);
  }
  await persistDB();
}
async function dbPersistMeals(meals) {
  dbRun(SQL_DB, "DELETE FROM meals");
  for (let m of meals) {
    let cols = ["slot","name","kcal","created"].concat(NUT_KEYS);
    let vals = [m.slot, m.name, m.kcal, new Date().toISOString()].concat(NUT_KEYS.map(k => m.sum[k] || 0));
    dbRun(SQL_DB, `INSERT INTO meals(${cols.join(",")}) VALUES(${cols.map(()=>"?").join(",")})`, vals);
  }
  await persistDB();
}
async function dbPersistRecipes(recipes) {
  dbRun(SQL_DB, "DELETE FROM recipes");
  for (let r of recipes) {
    let cols = ["name","slot_idx","kcal","steps","items"].concat(NUT_KEYS);
    let vals = [r.name, r.slotIdx || 0, r.kcal, r.steps || "", JSON.stringify(r.items || [])].concat(NUT_KEYS.map(k => r.sum[k] || 0));
    dbRun(SQL_DB, `INSERT INTO recipes(${cols.join(",")}) VALUES(${cols.map(()=>"?").join(",")})`, vals);
  }
  await persistDB();
}

/* Cargar todo desde la DB */
function dbLoadAll() {
  let m = dbAll(SQL_DB, "SELECT value FROM meta WHERE key='region'");
  let currentRegion = m.length ? m[0].value : "Venezuela";
  let pRow = dbAll(SQL_DB, "SELECT value FROM meta WHERE key='profile'");
  let userProfile = pRow.length ? JSON.parse(pRow[0].value) : null;
  let rows = dbAll(SQL_DB, "SELECT * FROM ingredients ORDER BY id");
  let customFoods = rows.filter(r => r.source === "custom").map(rowToFood);
  let srows = dbAll(SQL_DB, "SELECT * FROM meal_slots ORDER BY pos");
  let mealSlots = srows.length ? srows.map(r => ({name: r.name})) : [{name:"Desayuno"},{name:"Almuerzo"},{name:"Cena"}];
  let mrows = dbAll(SQL_DB, "SELECT * FROM meals ORDER BY id");
  let meals = mrows.map(r => {
    let sum = {}; NUT_KEYS.forEach(k => sum[k] = r[k] || 0);
    return {slot: r.slot, name: r.name, kcal: r.kcal, sum};
  });
  let rrows = dbAll(SQL_DB, "SELECT * FROM recipes ORDER BY id");
  let recipes = rrows.map(r => {
    let sum = {}; NUT_KEYS.forEach(k => sum[k] = r[k] || 0);
    return {name: r.name, items: JSON.parse(r.items || "[]"), sum, kcal: r.kcal, slotIdx: r.slot_idx, steps: r.steps || ""};
  });
  return {currentRegion, userProfile, customFoods, mealSlots, meals, recipes};
}
function rowToFood(r) { let f = {name: r.name}; NUT_KEYS.forEach(k => f[k] = r[k] || 0); return f; }

/* Exportar/importar .sqlite */
async function exportSQLite() {
  if (!SQL_DB) return;
  let data = SQL_DB.export();
  let blob = new Blob([data], {type: "application/x-sqlite3"});
  let a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "nutriia.sqlite";
  a.click();
  URL.revokeObjectURL(a.href);
}
async function importSQLite(file) {
  let buf = new Uint8Array(await file.arrayBuffer());
  if (!window.initSqlJs) {
    await new Promise((res, rej) => {
      let s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/sql-wasm.js";
      s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  const SQL = await window.initSqlJs({locateFile: f => "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/" + f});
  SQL_DB = new SQL.Database(buf);
  createSchema(SQL_DB);
  await persistDB();
}

window.NutriDB = {
  initDB, persistDB, dbAll, dbRun,
  dbPersistRegion, dbPersistProfile, dbPersistSlots, dbPersistFoods, dbPersistMeals, dbPersistRecipes,
  dbLoadAll, exportSQLite, importSQLite,
  get ready() { return dbReady; }
};
})();