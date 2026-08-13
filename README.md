# NutriIA v5

Asistente nutricional dinámico: ingredientes locales por región, recetas con IA, metas por comida y persistencia en SQLite.

## Estructura del proyecto

```
dieta/
├── index.html                  # Punto de entrada (carga los módulos)
├── assets/
│   └── schema.sql              # Esquema SQLite (portable a Flutter/sqflite)
├── docs/
│   └── README.md               # Este archivo
├── src/
│   ├── data/
│   │   ├── config.js           # Constantes nutricionales y objetivos
│   │   ├── foods.js            # Base de 15 alimentos globales (por 100g)
│   │   └── regions.js          # Perfiles regionales (Venezuela, México, Japón, etc.)
│   ├── db/
│   │   └── sqlite.js           # Capa de persistencia SQLite (sql.js/WASM + IndexedDB)
│   ├── core/
│   │   ├── analyzer.js         # Lógica de análisis nutricional (pura, sin DOM)
│   │   └── recipes.js          # Motor de recetas + redacción de pasos
│   └── ui/
│       ├── app.js              # Controlador UI (estado + render + handlers)
│       └── styles.css          # Estilos
├── nutriia_prototipo_v3.html   # Versión anterior (localStorage)
└── nutriia_prototipo_v5.html   # Versión monolítica (todo en un archivo)
```

## Arquitectura

```
┌─────────────────────────────────────────┐
│            index.html (UI)               │
├─────────────────────────────────────────┤
│              src/ui/app.js               │  ← controlador
├──────────────┬───────────┬──────────────┤
│ src/core/    │ src/core/ │   src/db/    │
│ analyzer.js  │ recipes.js│  sqlite.js   │  ← lógica + datos
├──────────────┴───────────┴──────────────┤
│           src/data/ (config, foods,      │  ← datos
│           regions)                        │
└─────────────────────────────────────────┘
```

### Capas

1. **data** — Constantes y datos nutricionales. Sin lógica, sin DOM.
2. **db** — Persistencia con SQLite real (sql.js compilado a WebAssembly). Persiste en IndexedDB. Exportable como `.sqlite`.
3. **core** — Lógica pura (análisis, motor de recetas). Sin dependencias del DOM. Portable a Dart.
4. **ui** — Controlador y estilos. Maneja estado, render y eventos.

## Cómo ejecutar

Abre `index.html` en un navegador. Necesita internet la primera vez (carga sql.js desde CDN). Después funciona offline.

Alternativa: servir con un servidor estático:
```bash
python -m http.server 8000
# o
npx serve .
```

## Persistencia

- **SQLite** (sql.js / WebAssembly) en el navegador, persistido en **IndexedDB**.
- Botón **Exportar .sqlite**: descarga el archivo real.
- Botón **Importar .sqlite**: carga un archivo `.sqlite`.
- El esquema está en `assets/schema.sql`.

## Migración a Flutter

El esquema SQL y la lógica de `core/` están diseñados para portar a Flutter:

1. **Esquema**: `assets/schema.sql` → se carga como asset en Flutter y se ejecuta con `sqflite`.
2. **Datos nutricionales** (`data/foods.js`, `data/regions.js`): pasan a JSON assets o a la tabla `ingredients`.
3. **Lógica** (`core/analyzer.js`, `core/recipes.js`): se traduce a Dart (funciones puras, sin DOM).
4. **Persistencia** (`db/sqlite.js`): se reemplaza por `DatabaseHelper` con `sqflite`.
5. **UI** (`ui/app.js`): se reemplaza por widgets Flutter.

### Estructura sugerida en Flutter

```
lib/
├── data/
│   ├── models/ingredient.dart
│   ├── models/meal.dart
│   ├── models/recipe.dart
│   ├── config.dart          # constantes
│   └── seed_data.dart       # base + regiones
├── db/
│   └── database_helper.dart  # sqflite
├── core/
│   ├── analyzer.dart         # análisis nutricional
│   └── recipe_engine.dart   # motor de recetas
└── ui/
    ├── screens/
    └── widgets/
```

### Ejemplo de DatabaseHelper en Flutter

```dart
import 'package:sqflite/sqflite.dart';
import 'package:flutter/services.dart' show rootBundle;
import 'package:path/path.dart';

class DatabaseHelper {
  static Database? _db;

  static Future<Database> get db async {
    if (_db != null) return _db!;
    final path = join(await getDatabasesPath(), 'nutriia.db');
    final exists = await databaseExists(path);
    if (!exists) {
      await Directory(dirname(path)).create(recursive: true);
      final schema = await rootBundle.loadString('assets/schema.sql');
      _db = await openDatabase(path, version: 1, onCreate: (db, v) async {
        for (final stmt in schema.split(';')) {
          if (stmt.trim().isNotEmpty) await db.execute(stmt);
        }
      });
    } else {
      _db = await openDatabase(path);
    }
    return _db!;
  }
}
```

## Funcionalidades

- **Región seleccionable** + autodetección por IP
- **Buscador de ingredientes** con autocomplete + Open Food Facts (respaldo)
- **Ingredientes personalizados** (se guardan en SQLite)
- **Metas por comida**: Desayuno 25%, Almuerzo 40%, Cena 35%
- **Evaluación de logro** de cada comida vs su meta
- **Balance del día** con detección de carencias y excesos
- **Motor de recetas IA** local que cubre carencias mínimas por comida
- **Redacción de recetas**: nombre + pasos de preparación
- **Recetas guardadas** persistentes
- **Saciedad estimada**
- **Exportar/importar base .sqlite**