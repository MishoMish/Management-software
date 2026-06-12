const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const DATA_DIR = path.join(__dirname, 'data');
const MONTHS_DIR = path.join(DATA_DIR, 'months');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Ensure directories exist
[DATA_DIR, MONTHS_DIR].forEach(d => {
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
});

// Default data files
const defaults = {
  'clients.json': [],
  'settings.json': {
    vatRate: 20,
    currency: '€',
    companyName: 'ТПК "ЩАСТИЕ"'
  }
};

Object.entries(defaults).forEach(([file, def]) => {
  const p = path.join(DATA_DIR, file);
  if (!fs.existsSync(p)) fs.writeFileSync(p, JSON.stringify(def, null, 2));
});

function readJSON(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJSON(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

// Clients
app.get('/api/clients', (req, res) => {
  res.json(readJSON(path.join(DATA_DIR, 'clients.json')));
});

app.post('/api/clients', (req, res) => {
  writeJSON(path.join(DATA_DIR, 'clients.json'), req.body);
  res.json({ ok: true });
});

// Settings
app.get('/api/settings', (req, res) => {
  res.json(readJSON(path.join(DATA_DIR, 'settings.json')));
});

app.post('/api/settings', (req, res) => {
  writeJSON(path.join(DATA_DIR, 'settings.json'), req.body);
  res.json({ ok: true });
});

// Months list
app.get('/api/months', (req, res) => {
  const files = fs.readdirSync(MONTHS_DIR)
    .filter(f => /^\d{4}-\d{2}\.json$/.test(f))
    .map(f => f.replace('.json', ''))
    .sort()
    .reverse();
  res.json(files);
});

// Single month
app.get('/api/months/:month', (req, res) => {
  const filePath = path.join(MONTHS_DIR, `${req.params.month}.json`);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'not found' });
  res.json(readJSON(filePath));
});

app.post('/api/months/:month', (req, res) => {
  writeJSON(path.join(MONTHS_DIR, `${req.params.month}.json`), req.body);
  res.json({ ok: true });
});

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n  ТПК "ЩАСТИЕ" — Приложението е стартирано!\n`);
  console.log(`  Отворете браузър на адрес: http://localhost:${PORT}\n`);
});
