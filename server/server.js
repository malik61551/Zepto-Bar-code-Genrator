const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;
const DB_FILE = path.join(__dirname, 'db.json');

app.use(cors());
app.use(express.json({ limit: '10mb' })); // Higher limit for handling embedded logo base64 payloads

// Middleware to require admin credentials
function requireAdmin(req, res, next) {
  const adminEmail = req.headers['x-admin-email'];
  if (adminEmail !== 'malik61551@gmail.com') {
    return res.status(403).json({ error: "Access Denied: Admin authentication required." });
  }
  next();
}

// Helper functions for Database read/write
function readDB() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const initialData = { history: [], templates: [], visits: 0 };
      fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
      return initialData;
    }
    const data = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(data);
    if (parsed.visits === undefined) parsed.visits = 0;
    return parsed;
  } catch (err) {
    console.error("Error reading database file: ", err);
    return { history: [], templates: [], visits: 0 };
  }
}

function writeDB(data) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error("Error writing database file: ", err);
  }
}

// --- API ENDPOINTS ---

// Visit Counter Endpoint
app.post('/api/visit', (req, res) => {
  const db = readDB();
  db.visits = (db.visits || 0) + 1;
  writeDB(db);
  res.json({ success: true, visits: db.visits });
});

app.get('/api/visits', requireAdmin, (req, res) => {
  const db = readDB();
  res.json({ visits: db.visits || 0 });
});

// 1. History Endpoints (Secured for Admin Access)
app.get('/api/history', requireAdmin, (req, res) => {
  const db = readDB();
  res.json(db.history || []);
});

app.post('/api/history', (req, res) => {
  const db = readDB();
  const newJob = req.body;
  
  if (!db.history) db.history = [];
  
  // Prepend to show latest first
  db.history.unshift(newJob);
  writeDB(db);
  
  // Clean response - do not leak history list to non-admin users
  res.status(201).json({ success: true, message: "Job processed successfully." });
});

app.delete('/api/history/:id', requireAdmin, (req, res) => {
  const db = readDB();
  const jobId = req.params.id;
  
  if (db.history) {
    db.history = db.history.filter(job => job.id !== jobId);
    writeDB(db);
  }
  
  res.json(db.history || []);
});

// 2. Templates Endpoints
app.get('/api/templates', (req, res) => {
  const db = readDB();
  res.json(db.templates || []);
});

app.post('/api/templates', (req, res) => {
  const db = readDB();
  const newTemplate = req.body;
  
  if (!db.templates) db.templates = [];
  
  db.templates.push(newTemplate);
  writeDB(db);
  
  res.status(201).json(db.templates);
});

app.delete('/api/templates/:id', (req, res) => {
  const db = readDB();
  const templateId = req.params.id;
  
  if (db.templates) {
    db.templates = db.templates.filter(tmpl => tmpl.id !== templateId);
    writeDB(db);
  }
  
  res.json(db.templates || []);
});

// --- SERVE PRODUCTION BUILD ---
// If the static build exists, serve it
const clientBuildPath = path.join(__dirname, '../dist');
if (fs.existsSync(clientBuildPath)) {
  app.use(express.static(clientBuildPath));
  app.get('/{*splat}', (req, res) => {
    res.sendFile(path.join(clientBuildPath, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.send('PO Barcode Backend running. Serve client in development mode.');
  });
}

app.listen(PORT, () => {
  console.log(`=========================================`);
  console.log(` Server is running on port ${PORT}`);
  console.log(` API Endpoint: http://localhost:${PORT}/api`);
  console.log(`=========================================`);
});
