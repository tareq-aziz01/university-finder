// server.js
require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// serve static frontend
app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 3000;

app.get('/api/universities', async (req, res) => {
  try {
    const { country, name, state } = req.query;

    if (process.env.USE_RAPIDAPI === 'true') {
      const rapidKey = process.env.RAPIDAPI_KEY;
      const rapidHost = process.env.RAPIDAPI_HOST;
      const base = process.env.RAPIDAPI_BASE_URL;

      if (!rapidKey || !rapidHost || !base) {
        return res.status(500).json({ error: 'RapidAPI mode enabled but RAPIDAPI_* env variables missing' });
      }

      const params = {};
      if (country) params.country = country;
      if (name) params.name = name;

      const url = base + '?' + new URLSearchParams(params).toString();

      const resp = await axios.get(url, {
        headers: {
          'X-RapidAPI-Key': rapidKey,
          'X-RapidAPI-Host': rapidHost
        }
      });

      let data = resp.data;
      if (state) {
        data = (data || []).filter(u => ((u['state-province'] || u.state || '') + '').toLowerCase().includes(state.toLowerCase()));
      }

      return res.json(data);
    }

    // Default: Hipolabs (no key needed)
    const params = {};
    if (country) params.country = country;
    if (name) params.name = name;

    const hipolabsUrl = 'http://universities.hipolabs.com/search?' + new URLSearchParams(params).toString();
    const resp = await axios.get(hipolabsUrl);
    let data = resp.data;

    if (state) {
      data = (data || []).filter(u => ((u['state-province'] || u.state || '') + '').toLowerCase().includes(state.toLowerCase()));
    }

    res.json(data);
  } catch (err) {
    console.error(err && err.toString());
    res.status(500).json({ error: 'Server error' });
  }
});

// fallback for SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
