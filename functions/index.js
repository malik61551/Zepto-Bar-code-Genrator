const functions = require('firebase-functions');
const admin = require('firebase-admin');
const express = require('express');
const cors = require('cors');

admin.initializeApp();
const db = admin.firestore();

const app = express();

app.use(cors({ origin: true }));
app.use(express.json({ limit: '10mb' }));

// Middleware to require admin credentials
function requireAdmin(req, res, next) {
  const adminEmail = req.headers['x-admin-email'];
  if (adminEmail !== 'malik61551@gmail.com') {
    return res.status(403).json({ error: "Access Denied: Admin authentication required." });
  }
  next();
}

// --- API ENDPOINTS ---

// Visit Counter Endpoint
app.post('/visit', async (req, res) => {
  try {
    const visitRef = db.collection('metrics').doc('visits');
    await visitRef.set(
      { count: admin.firestore.FieldValue.increment(1) },
      { merge: true }
    );
    const doc = await visitRef.get();
    const count = doc.exists ? doc.data().count : 1;
    res.json({ success: true, visits: count });
  } catch (err) {
    console.error("Error logging visit: ", err);
    res.status(500).json({ error: "Failed to log visit" });
  }
});

app.get('/visits', requireAdmin, async (req, res) => {
  try {
    const doc = await db.collection('metrics').doc('visits').get();
    const count = doc.exists ? doc.data().count : 0;
    res.json({ visits: count });
  } catch (err) {
    console.error("Error fetching visits: ", err);
    res.status(500).json({ error: "Failed to fetch visits" });
  }
});

// 1. History Endpoints (Secured for Admin Access)
app.get('/history', requireAdmin, async (req, res) => {
  try {
    const snapshot = await db.collection('jobs').orderBy('timestamp', 'desc').get();
    const jobs = [];
    snapshot.forEach(doc => {
      jobs.push(doc.data());
    });
    res.json(jobs);
  } catch (err) {
    console.error("Error fetching history: ", err);
    res.status(500).json({ error: "Failed to fetch history" });
  }
});

app.post('/history', async (req, res) => {
  try {
    const newJob = req.body;
    if (!newJob || !newJob.id) {
      return res.status(400).json({ error: "Invalid job payload" });
    }
    await db.collection('jobs').doc(newJob.id).set(newJob);
    res.status(201).json({ success: true, message: "Job processed successfully." });
  } catch (err) {
    console.error("Error saving job: ", err);
    res.status(500).json({ error: "Failed to save job" });
  }
});

app.delete('/history/:id', requireAdmin, async (req, res) => {
  try {
    const jobId = req.params.id;
    await db.collection('jobs').doc(jobId).delete();
    
    // Return updated history
    const snapshot = await db.collection('jobs').orderBy('timestamp', 'desc').get();
    const jobs = [];
    snapshot.forEach(doc => {
      jobs.push(doc.data());
    });
    res.json(jobs);
  } catch (err) {
    console.error("Error deleting job: ", err);
    res.status(500).json({ error: "Failed to delete job" });
  }
});

// 2. Templates Endpoints
app.get('/templates', async (req, res) => {
  try {
    const snapshot = await db.collection('templates').get();
    const templates = [];
    snapshot.forEach(doc => {
      templates.push(doc.data());
    });
    res.json(templates);
  } catch (err) {
    console.error("Error fetching templates: ", err);
    res.status(500).json({ error: "Failed to fetch templates" });
  }
});

app.post('/templates', async (req, res) => {
  try {
    const newTemplate = req.body;
    if (!newTemplate || !newTemplate.id) {
      return res.status(400).json({ error: "Invalid template payload" });
    }
    await db.collection('templates').doc(newTemplate.id).set(newTemplate);
    
    // Return updated templates list
    const snapshot = await db.collection('templates').get();
    const templates = [];
    snapshot.forEach(doc => {
      templates.push(doc.data());
    });
    res.status(201).json(templates);
  } catch (err) {
    console.error("Error saving template: ", err);
    res.status(500).json({ error: "Failed to save template" });
  }
});

app.delete('/templates/:id', async (req, res) => {
  try {
    const templateId = req.params.id;
    await db.collection('templates').doc(templateId).delete();
    
    // Return updated templates list
    const snapshot = await db.collection('templates').get();
    const templates = [];
    snapshot.forEach(doc => {
      templates.push(doc.data());
    });
    res.json(templates);
  } catch (err) {
    console.error("Error deleting template: ", err);
    res.status(500).json({ error: "Failed to delete template" });
  }
});

// Expose Express App as a Single Cloud Function
exports.api = functions.https.onRequest(app);
