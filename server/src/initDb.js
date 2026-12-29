import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './db.js';
const here = path.dirname(fileURLToPath(import.meta.url));
try {
  const sql = fs.readFileSync(path.join(here, '../sql/schema.sql'), 'utf8');
  await pool.query(sql);
  const count = await pool.query('SELECT COUNT(*)::int AS count FROM providers');
  if (count.rows[0].count === 0) {
    const p1 = await pool.query(`INSERT INTO providers (company_name,contact_name,email,phone,transport_modes,verified) VALUES
      ('BlueWave Logistics','Arun Kumar','ops@bluewave.demo','+91 90000 10001',ARRAY['Sea','Road'],true),
      ('Southern Freight Co.','Meena Raj','hello@southernfreight.demo','+91 90000 10002',ARRAY['Road','Rail'],true),
      ('Pending Provider Demo','Demo Contact','pending@provider.demo','+91 90000 10003',ARRAY['Air'],false) RETURNING id`);
    const ids = p1.rows.map(r => r.id);
    await pool.query(`INSERT INTO listings (provider_id,title,mode,origin,destination,departure_date,capacity_cbm,available_cbm,max_weight_kg,price_per_cbm,allowed_cargo,temperature_controlled) VALUES
      ($1,'Shared 40ft container – weekly sailing','Sea','Chennai, India','Dubai, UAE',CURRENT_DATE + 10,67,18,26000,4200,ARRAY['General','Textiles','Electronics'],false),
      ($2,'Dedicated freight capacity – South route','Road','Salem, India','Bengaluru, India',CURRENT_DATE + 4,22,9,12000,1800,ARRAY['General','Textiles','Machinery'],false),
      ($1,'Temperature-controlled sea freight','Sea','Chennai, India','Singapore',CURRENT_DATE + 15,30,12,18000,6100,ARRAY['Food','Pharmaceuticals'],true)`, ids[0], ids[1]);
  }
  console.log('CargoShare database schema is ready.');
} catch (error) {
  console.error('Database initialization failed:', error.message);
  process.exitCode = 1;
} finally { await pool.end(); }
