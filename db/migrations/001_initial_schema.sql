-- AstroVerse PostgreSQL Schema (Supabase)
-- Migration: 001_initial_schema.sql

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. users
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id BIGINT UNIQUE,
  telegram_username TEXT,
  first_name TEXT,
  last_name TEXT,
  language_code TEXT NOT NULL DEFAULT 'en',
  referral_code TEXT UNIQUE NOT NULL,
  referred_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_users_telegram_id ON users(telegram_id);

-- 2. birth_profiles
CREATE TABLE birth_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT 'Primary',
  is_primary BOOLEAN NOT NULL DEFAULT TRUE,
  birth_date DATE NOT NULL,
  birth_time TIME,
  birth_time_unknown BOOLEAN NOT NULL DEFAULT FALSE,
  birth_city TEXT NOT NULL,
  birth_country TEXT,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  timezone TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_birth_profiles_user_id ON birth_profiles(user_id);

-- 3. astrology_preferences
CREATE TABLE astrology_preferences (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  preferred_system TEXT NOT NULL CHECK (preferred_system IN ('western', 'vedic')) DEFAULT 'western',
  ayanamsa TEXT NOT NULL DEFAULT 'lahiri',
  house_system TEXT NOT NULL DEFAULT 'placidus',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. birth_chart_calculations
CREATE TABLE birth_chart_calculations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  birth_profile_id UUID NOT NULL REFERENCES birth_profiles(id) ON DELETE CASCADE,
  system TEXT NOT NULL CHECK (system IN ('western', 'vedic')),
  ayanamsa TEXT,
  house_system TEXT NOT NULL,
  sun_sign TEXT NOT NULL,
  moon_sign TEXT NOT NULL,
  ascendant_sign TEXT,
  accuracy_limited BOOLEAN NOT NULL DEFAULT FALSE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  calculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(birth_profile_id, system)
);
CREATE INDEX idx_charts_profile ON birth_chart_calculations(birth_profile_id);

-- 5. planetary_positions
CREATE TABLE planetary_positions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chart_id UUID NOT NULL REFERENCES birth_chart_calculations(id) ON DELETE CASCADE,
  planet TEXT NOT NULL,
  sign TEXT NOT NULL,
  degree DOUBLE PRECISION NOT NULL,
  house INTEGER,
  retrograde BOOLEAN NOT NULL DEFAULT FALSE,
  nakshatra TEXT
);
CREATE INDEX idx_planetary_positions_chart ON planetary_positions(chart_id);

-- 6. readings
CREATE TABLE readings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  chart_id UUID REFERENCES birth_chart_calculations(id) ON DELETE SET NULL,
  reading_type TEXT NOT NULL CHECK (reading_type IN ('daily', 'weekly', 'monthly', 'natal_report', 'career', 'love', 'growth')),
  system TEXT NOT NULL CHECK (system IN ('western', 'vedic')),
  reading_date DATE,
  title TEXT NOT NULL,
  content JSONB NOT NULL,
  is_saved BOOLEAN NOT NULL DEFAULT FALSE,
  tokens_used INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_readings_user_date ON readings(user_id, reading_date DESC);

-- 7. tarot_draws
CREATE TABLE tarot_draws (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  spread_type TEXT NOT NULL CHECK (spread_type IN ('daily', 'one_card', 'three_card')),
  question TEXT,
  cards JSONB NOT NULL,
  interpretation JSONB,
  is_saved BOOLEAN NOT NULL DEFAULT FALSE,
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_tarot_draws_user ON tarot_draws(user_id, created_at DESC);

-- 8. compatibility_reports
CREATE TABLE compatibility_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  profile_a_id UUID NOT NULL REFERENCES birth_profiles(id) ON DELETE CASCADE,
  profile_b_id UUID NOT NULL REFERENCES birth_profiles(id) ON DELETE CASCADE,
  system TEXT NOT NULL CHECK (system IN ('western', 'vedic')),
  preview_content JSONB NOT NULL,
  full_content JSONB,
  is_unlocked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_compat_user ON compatibility_reports(user_id);

-- 9. products
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  product_type TEXT NOT NULL CHECK (product_type IN ('one_time', 'subscription')),
  stars_price INTEGER NOT NULL CHECK (stars_price >= 0),
  usd_equivalent NUMERIC(10, 2) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. purchases
CREATE TABLE purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  telegram_payment_charge_id TEXT UNIQUE,
  provider_payment_charge_id TEXT,
  stars_amount INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
  idempotency_key TEXT UNIQUE NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_purchases_user ON purchases(user_id);

-- 11. subscriptions
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  status TEXT NOT NULL CHECK (status IN ('active', 'expired', 'cancelled')),
  current_period_start TIMESTAMPTZ NOT NULL,
  current_period_end TIMESTAMPTZ NOT NULL,
  auto_renew BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_subscriptions_user ON subscriptions(user_id, status);

-- 12. payment_events
CREATE TABLE payment_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_id UUID REFERENCES purchases(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  external_event_id TEXT UNIQUE,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. referrals
CREATE TABLE referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  referred_user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  reward_granted BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. notification_preferences
CREATE TABLE notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  daily_guidance_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  daily_guidance_hour SMALLINT NOT NULL DEFAULT 8 CHECK (daily_guidance_hour BETWEEN 0 AND 23),
  weekly_summary_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. user_consents
CREATE TABLE user_consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  consent_type TEXT NOT NULL,
  granted BOOLEAN NOT NULL,
  ip_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. admin_users
CREATE TABLE admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('superadmin', 'support', 'analyst')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. audit_logs
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);

-- Enable Row Level Security on user-owned tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE birth_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE tarot_draws ENABLE ROW LEVEL SECURITY;
ALTER TABLE compatibility_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;
