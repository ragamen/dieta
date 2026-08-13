-- NutriIA — Esquema SQLite portable a Flutter (sqflite)
-- Este esquema es idéntico al que usa la app web (sql.js) y puede abrirse
-- directamente en Android/iOS con el paquete sqflite de Flutter.

-- Ingredientes: base global + regionales + personalizados del usuario
CREATE TABLE IF NOT EXISTS ingredients (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  name    TEXT NOT NULL UNIQUE,
  source  TEXT NOT NULL,          -- 'base' | 'region' | 'custom'
  region  TEXT,                   -- región/país si source='region', NULL si 'base'
  e       REAL,                    -- energía kcal/100g
  p       REAL,                    -- proteína g/100g
  c       REAL,                    -- carbohidratos g/100g
  f       REAL,                    -- fibra g/100g
  ca      REAL,                    -- calcio mg/100g
  fe      REAL,                    -- hierro mg/100g
  mg      REAL,                    -- magnesio mg/100g
  k       REAL,                    -- potasio mg/100g
  zn      REAL,                    -- zinc mg/100g
  na      REAL,                    -- sodio mg/100g
  leu     REAL,                    -- leucina mg/100g
  lys     REAL,                    -- lisina mg/100g
  thr     REAL,                    -- treonina mg/100g
  trp     REAL,                    -- triptófano mg/100g
  val     REAL,                    -- valina mg/100g
  ile     REAL,                    -- isoleucina mg/100g
  met     REAL,                    -- metionina mg/100g
  phe     REAL,                    -- fenilalanina mg/100g
  hist    REAL,                    -- histidina mg/100g
  lut     REAL,                    -- luteína mg/100g
  zea     REAL,                    -- zeaxantina mg/100g
  vc      REAL                     -- vitamina C mg/100g
);

-- Comidas registradas en el día
CREATE TABLE IF NOT EXISTS meals (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  slot    INTEGER NOT NULL,        -- 0=Desayuno, 1=Almuerzo, 2=Cena, 3+=meriendas
  name    TEXT NOT NULL,
  kcal    REAL NOT NULL,
  created TEXT NOT NULL,           -- ISO timestamp
  e REAL, p REAL, c REAL, f REAL, ca REAL, fe REAL, mg REAL, k REAL, zn REAL, na REAL,
  leu REAL, lys REAL, thr REAL, trp REAL, val REAL, ile REAL, met REAL, phe REAL, hist REAL,
  lut REAL, zea REAL, vc REAL
);

-- Recetas guardadas
CREATE TABLE IF NOT EXISTS recipes (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  name     TEXT NOT NULL,
  slot_idx INTEGER NOT NULL,
  kcal     REAL NOT NULL,
  steps    TEXT,                   -- pasos de preparación (redactados por IA)
  items    TEXT NOT NULL,          -- JSON: [{i: idx_ingrediente, q: gramos}]
  e REAL, p REAL, c REAL, f REAL, ca REAL, fe REAL, mg REAL, k REAL, zn REAL, na REAL,
  leu REAL, lys REAL, thr REAL, trp REAL, val REAL, ile REAL, met REAL, phe REAL, hist REAL,
  lut REAL, zea REAL, vc REAL
);

-- Slots de comidas (nombres personalizables)
CREATE TABLE IF NOT EXISTS meal_slots (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  pos  INTEGER NOT NULL             -- posición/orden
);

-- Metadata (región seleccionada, configuraciones)
CREATE TABLE IF NOT EXISTS meta (
  key   TEXT PRIMARY KEY,
  value TEXT
);

-- Índices útiles
CREATE INDEX IF NOT EXISTS idx_ingredients_source ON ingredients(source);
CREATE INDEX IF NOT EXISTS idx_ingredients_region ON ingredients(region);
CREATE INDEX IF NOT EXISTS idx_meals_slot ON meals(slot);
CREATE INDEX IF NOT EXISTS idx_recipes_slot ON recipes(slot_idx);

-- Datos semilla: slots por defecto
INSERT OR IGNORE INTO meal_slots(name, pos) VALUES ('Desayuno', 0);
INSERT OR IGNORE INTO meal_slots(name, pos) VALUES ('Almuerzo', 1);
INSERT OR IGNORE INTO meal_slots(name, pos) VALUES ('Cena', 2);

-- Metadata por defecto
INSERT OR IGNORE INTO meta(key, value) VALUES ('region', 'Venezuela');
INSERT OR IGNORE INTO meta(key, value) VALUES ('schema_version', '1');