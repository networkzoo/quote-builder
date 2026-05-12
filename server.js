const express = require('express');
const cors = require('cors');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
const pool = new Pool({
  user: process.env.DB_USER || 'quote_user',
  password: process.env.DB_PASSWORD || 'secure_password',
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'networkzoo_quotes',
});

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'dist')));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

// Calculate pricing
app.post('/api/quote/calculate', (req, res) => {
  const { vcpu, ram, disk, windowsOS, backup, sophos, ztna, sql } = req.body;

  const pricing = {
    base: 75,
    vcpu: 4.25,
    ram: 0.50,
    disk: 0.018,
    windowsOS: { standard: 35, rds: 25 },
    backup: 15,
    sophos: 17.82,
    ztna: 45,
    sql: 188.67,
  };

  let total = pricing.base;
  total += vcpu * pricing.vcpu;
  total += ram * pricing.ram;
  total += disk * pricing.disk;

  if (windowsOS && windowsOS !== 'none') {
    total += pricing.windowsOS[windowsOS] || 0;
  }
  if (backup) total += pricing.backup;
  if (sophos) total += pricing.sophos;
  if (ztna) total += pricing.ztna;
  if (sql) total += pricing.sql;

  res.json({
    monthlyPrice: total,
    annualPrice: total * 12,
    components: {
      base: pricing.base,
      vcpu: vcpu * pricing.vcpu,
      ram: ram * pricing.ram,
      disk: disk * pricing.disk,
      backup: backup ? pricing.backup : 0,
      sophos: sophos ? pricing.sophos : 0,
      ztna: ztna ? pricing.ztna : 0,
      sql: sql ? pricing.sql : 0,
      windows: windowsOS && windowsOS !== 'none' ? pricing.windowsOS[windowsOS] : 0,
    },
  });
});

// Save quote to database
app.post('/api/quote/save', async (req, res) => {
  const { company, contact, email, config, monthlyPrice, breakdown } = req.body;

  if (!company || !email) {
    return res.status(400).json({ error: 'Company and email are required' });
  }

  try {
    const result = await pool.query(
      'INSERT INTO quotes (company, contact_name, email, config, monthly_price, breakdown, created_at) VALUES ($1, $2, $3, $4, $5, $6, NOW()) RETURNING id',
      [company, contact || null, email, JSON.stringify(config), monthlyPrice, JSON.stringify(breakdown)]
    );

    res.json({
      success: true,
      quoteId: result.rows[0].id,
      message: 'Quote saved successfully',
    });
  } catch (err) {
    console.error('Save quote error:', err);
    res.status(500).json({ error: 'Failed to save quote' });
  }
});

// List quotes (admin)
app.get('/api/quotes', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, company, contact_name, email, monthly_price, created_at FROM quotes ORDER BY created_at DESC LIMIT 100'
    );
    res.json(result.rows);
  } catch (err) {
    console.error('List quotes error:', err);
    res.status(500).json({ error: 'Failed to fetch quotes' });
  }
});

// Get single quote
app.get('/api/quotes/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      'SELECT * FROM quotes WHERE id = $1',
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Quote not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Get quote error:', err);
    res.status(500).json({ error: 'Failed to fetch quote' });
  }
});

// Serve React app for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Quote Builder API running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});
