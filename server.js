const express = require('express');
const path = require('path');
const compression = require('compression');
const helmet = require('helmet');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 8000;

// Security and compression middlewares
app.use(helmet({
  contentSecurityPolicy: false, // Disabled for local dev (inline scripts/sql.js WASM)
}));
app.use(compression());
app.use(cors());

// Serve static files from the root directory
app.use(express.static(__dirname, {
  setHeaders: (res, filePath) => {
    // Basic cache control for static assets
    if (filePath.endsWith('.js') || filePath.endsWith('.css') || filePath.endsWith('.sql')) {
      res.setHeader('Cache-Control', 'public, max-age=31536000');
    }
  }
}));

// Fallback to index.html for SPA routing (if any) or base path
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`NutriIA (Express) corriendo en http://localhost:${PORT}`);
  console.log(`Presiona Ctrl+C para detener`);
});