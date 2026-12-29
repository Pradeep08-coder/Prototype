import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { pool } from './db.js';
import { evaluateCompatibility } from './compatibility.js';
dotenv.config();
const app = express();
const allowedOrigins = (process.env.CLIENT_ORIGINS || process.env.CLIENT_ORIGIN || 'http://localhost:5173,https://pradeep08-coder.github.io')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    // Requests without an Origin header (health checks and server-to-server calls) are allowed.
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin not allowed by CargoShare API CORS policy.'));
  }
}));
app.use(express.json());
const port = Number(process.env.PORT || 4000);

app.get('/api/health', async (_req, res) => {
  try { await pool.query('SELECT 1'); res.json({ ok: true, service: 'CargoShare API' }); }
  catch { res.status(503).json({ ok: false, error: 'Database unavailable' }); }
});

app.get('/api/listings', async (req, res) => {
  try {
    const values = []; let where = "WHERE l.status = 'available' AND l.available_cbm > 0";
    for (const key of ['origin','destination','mode']) {
      if (req.query[key]) { values.push(`%${req.query[key]}%`); where += ` AND l.${key} ILIKE $${values.length}`; }
    }
    const { rows } = await pool.query(`SELECT l.*, p.company_name, p.verified FROM listings l JOIN providers p ON p.id=l.provider_id ${where} ORDER BY l.departure_date ASC`, values);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/listings', async (req, res) => {
  const { providerId, title, mode, origin, destination, departureDate, capacityCbm, maxWeightKg, pricePerCbm, allowedCargo, temperatureControlled } = req.body;
  if (!providerId || !title || !mode || !origin || !destination || !departureDate || !(Number(capacityCbm) > 0) || !(Number(pricePerCbm) >= 0)) return res.status(400).json({ error: 'Please provide all required listing fields.' });
  try {
    const provider = await pool.query('SELECT verified FROM providers WHERE id=$1', [providerId]);
    if (!provider.rowCount) return res.status(404).json({ error: 'Provider not found.' });
    if (!provider.rows[0].verified) return res.status(403).json({ error: 'Provider must be approved before publishing listings.' });
    const { rows } = await pool.query(`INSERT INTO listings (provider_id,title,mode,origin,destination,departure_date,capacity_cbm,available_cbm,max_weight_kg,price_per_cbm,allowed_cargo,temperature_controlled)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$7,$8,$9,$10,$11) RETURNING *`, [providerId,title,mode,origin,destination,departureDate,capacityCbm,maxWeightKg || 0,pricePerCbm,allowedCargo || ['General'],!!temperatureControlled]);
    res.status(201).json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/compatibility', async (req, res) => {
  const { listingId, cargo } = req.body;
  try {
    const { rows } = await pool.query('SELECT * FROM listings WHERE id=$1', [listingId]);
    if (!rows[0]) return res.status(404).json({ error: 'Listing not found.' });
    res.json(evaluateCompatibility(rows[0], cargo || {}));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/bookings', async (req, res) => {
  const { listingId, traderName, traderEmail, cargoType, cargoDescription, volumeCbm, weightKg, requiresTemperatureControl } = req.body;
  const volume = Number(volumeCbm); const weight = Number(weightKg);
  if (!listingId || !traderName || !traderEmail || !cargoType || !(volume > 0) || !(weight >= 0)) return res.status(400).json({ error: 'Complete all required booking fields.' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await client.query('SELECT * FROM listings WHERE id=$1 FOR UPDATE', [listingId]);
    const listing = result.rows[0];
    if (!listing || listing.status !== 'available') { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Listing is no longer available.' }); }
    const compatibility = evaluateCompatibility(listing, { cargoType, volumeCbm: volume, weightKg: weight, requiresTemperatureControl });
    if (!compatibility.compatible) { await client.query('ROLLBACK'); return res.status(409).json({ error: 'Cargo is not compatible.', compatibility }); }
    const booking = await client.query(`INSERT INTO bookings (listing_id,trader_name,trader_email,cargo_type,cargo_description,volume_cbm,weight_kg,requires_temperature_control)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`, [listingId,traderName,traderEmail,cargoType,cargoDescription || '',volume,weight,!!requiresTemperatureControl]);
    const remaining = Number(listing.available_cbm) - volume;
    await client.query("UPDATE listings SET available_cbm=$1, status=CASE WHEN $1 <= 0 THEN 'full' ELSE 'available' END WHERE id=$2", [remaining, listingId]);
    await client.query('COMMIT');
    res.status(201).json({ booking: booking.rows[0], remainingCbm: remaining });
  } catch (e) { await client.query('ROLLBACK'); res.status(500).json({ error: e.message }); }
  finally { client.release(); }
});

app.get('/api/bookings', async (_req, res) => {
  try { const { rows } = await pool.query(`SELECT b.*,l.title,l.origin,l.destination,l.mode,p.company_name FROM bookings b JOIN listings l ON l.id=b.listing_id JOIN providers p ON p.id=l.provider_id ORDER BY b.created_at DESC`); res.json(rows); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/providers', async (_req, res) => {
  try { const { rows } = await pool.query('SELECT id,company_name,contact_name,email,phone,transport_modes,verified,created_at FROM providers ORDER BY created_at DESC'); res.json(rows); }
  catch (e) { res.status(500).json({ error: e.message }); }
});
app.post('/api/providers', async (req, res) => {
  const { companyName, contactName, email, phone, transportModes } = req.body;
  if (!companyName || !contactName || !email) return res.status(400).json({ error: 'Company name, contact name and email are required.' });
  try { const { rows } = await pool.query('INSERT INTO providers (company_name,contact_name,email,phone,transport_modes) VALUES ($1,$2,$3,$4,$5) RETURNING *', [companyName,contactName,email,phone || '',transportModes || ['Road']]); res.status(201).json(rows[0]); }
  catch (e) { res.status(400).json({ error: e.code === '23505' ? 'That email is already registered.' : e.message }); }
});
app.patch('/api/providers/:id/verification', async (req, res) => {
  try { const { rows } = await pool.query('UPDATE providers SET verified=$1 WHERE id=$2 RETURNING *', [!!req.body.verified, req.params.id]); if (!rows[0]) return res.status(404).json({ error: 'Provider not found.' }); res.json(rows[0]); }
  catch (e) { res.status(500).json({ error: e.message }); }
});
app.get('/api/stats', async (_req, res) => {
  try {
    const [p,l,b] = await Promise.all([pool.query('SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE verified)::int AS approved FROM providers'),pool.query("SELECT COUNT(*)::int AS total, COALESCE(SUM(available_cbm),0)::numeric AS available FROM listings WHERE status='available'"),pool.query("SELECT COUNT(*)::int AS total, COALESCE(SUM(volume_cbm),0)::numeric AS booked FROM bookings WHERE status='confirmed'")]);
    res.json({ providers:p.rows[0], listings:l.rows[0], bookings:b.rows[0] });
  } catch(e) { res.status(500).json({error:e.message}); }
});

app.listen(port, () => console.log(`CargoShare API listening on http://localhost:${port}`));
