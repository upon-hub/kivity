const https = require('https');

const GOOGLE_API_KEY = process.env.GOOGLE_MAPS_API_KEY;

function fetchGoogle(q, res) {
  const path = '/maps/api/place/autocomplete/json?input=' +
    encodeURIComponent(q) +
    '&types=geocode&language=en&key=' +
    GOOGLE_API_KEY;

  const options = {
    hostname: 'maps.googleapis.com',
    path: path,
    method: 'GET',
    headers: { 'Accept': 'application/json' },
  };

  const upstream = https.request(options, (upstream_res) => {
    let body = '';
    upstream_res.on('data', (chunk) => { body += chunk; });
    upstream_res.on('end', () => {
      if (upstream_res.statusCode !== 200) {
        res.status(upstream_res.statusCode).json({ error: 'Google Places error: ' + upstream_res.statusCode });
        return;
      }
      try {
        const data = JSON.parse(body);
        if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
          res.status(502).json({ error: 'Google Places API: ' + data.status });
          return;
        }
        const results = (data.predictions || []).slice(0, 5).map((p) => ({
          place_id: p.place_id,
          display_name: p.description,
        }));
        res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate');
        res.status(200).json(results);
      } catch (e) {
        res.status(500).json({ error: 'Invalid JSON from Google Places' });
      }
    });
  });

  upstream.on('error', (err) => {
    res.status(500).json({ error: err.message });
  });

  upstream.setTimeout(8000, () => {
    upstream.destroy();
    res.status(504).json({ error: 'Google Places request timed out' });
  });

  upstream.end();
}

function fetchNominatim(q, res) {
  const path = '/search?format=json&limit=5&addressdetails=1&q=' + encodeURIComponent(q);
  const options = {
    hostname: 'nominatim.openstreetmap.org',
    path: path,
    method: 'GET',
    headers: {
      'User-Agent': 'Kivity-App/1.0 (https://kivity.app)',
      'Accept': 'application/json',
    },
  };

  const upstream = https.request(options, (upstream_res) => {
    let body = '';
    upstream_res.on('data', (chunk) => { body += chunk; });
    upstream_res.on('end', () => {
      if (upstream_res.statusCode !== 200) {
        res.status(upstream_res.statusCode).json({ error: 'Nominatim error: ' + upstream_res.statusCode });
        return;
      }
      try {
        const data = JSON.parse(body);
        res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate');
        res.status(200).json(data);
      } catch (e) {
        res.status(500).json({ error: 'Invalid JSON from Nominatim' });
      }
    });
  });

  upstream.on('error', (err) => {
    res.status(500).json({ error: err.message });
  });

  upstream.setTimeout(8000, () => {
    upstream.destroy();
    res.status(504).json({ error: 'Nominatim request timed out' });
  });

  upstream.end();
}

module.exports = function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q.length < 3) {
    res.status(400).json({ error: 'Query must be at least 3 characters' });
    return;
  }

  if (GOOGLE_API_KEY) {
    fetchGoogle(q, res);
  } else {
    fetchNominatim(q, res);
  }
};
