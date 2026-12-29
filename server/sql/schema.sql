CREATE TABLE IF NOT EXISTS providers (
  id SERIAL PRIMARY KEY,
  company_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  transport_modes TEXT[] NOT NULL DEFAULT ARRAY['Road'],
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS listings (
  id SERIAL PRIMARY KEY,
  provider_id INTEGER NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('Road','Rail','Sea','Air')),
  origin TEXT NOT NULL,
  destination TEXT NOT NULL,
  departure_date DATE NOT NULL,
  capacity_cbm NUMERIC(10,2) NOT NULL CHECK (capacity_cbm > 0),
  available_cbm NUMERIC(10,2) NOT NULL CHECK (available_cbm >= 0 AND available_cbm <= capacity_cbm),
  max_weight_kg NUMERIC(12,2) NOT NULL DEFAULT 0,
  price_per_cbm NUMERIC(12,2) NOT NULL CHECK (price_per_cbm >= 0),
  allowed_cargo TEXT[] NOT NULL DEFAULT ARRAY['General'],
  temperature_controlled BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available','full','cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookings (
  id SERIAL PRIMARY KEY,
  listing_id INTEGER NOT NULL REFERENCES listings(id),
  trader_name TEXT NOT NULL,
  trader_email TEXT NOT NULL,
  cargo_type TEXT NOT NULL,
  cargo_description TEXT,
  volume_cbm NUMERIC(10,2) NOT NULL CHECK (volume_cbm > 0),
  weight_kg NUMERIC(12,2) NOT NULL CHECK (weight_kg >= 0),
  requires_temperature_control BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_listings_route ON listings (LOWER(origin), LOWER(destination), departure_date);
CREATE INDEX IF NOT EXISTS idx_bookings_listing ON bookings (listing_id);
