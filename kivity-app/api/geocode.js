const https = require('https');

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
};
