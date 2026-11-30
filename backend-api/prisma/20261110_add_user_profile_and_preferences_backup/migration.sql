-- Migration: add_user_profile_and_preferences
-- Safe to run on existing database — adds nullable columns and new enum types only.
-- Does NOT drop any existing column, table or data.

-- ─── New enum types ────────────────────────────────────────────────────────────

CREATE TYPE "TravelStyle" AS ENUM (
  'ADVENTURE',
  'RELAXATION',
  'CULTURAL',
  'FOOD',
  'NATURE',
  'FAMILY'
);

CREATE TYPE "BudgetRange" AS ENUM (
  'LOW',
  'MEDIUM',
  'HIGH',
  'FLEXIBLE'
);

CREATE TYPE "TransportType" AS ENUM (
  'MOTORBIKE',
  'CAR',
  'BUS',
  'TRAIN',
  'AIRPLANE'
);

-- ─── Profile columns on User ───────────────────────────────────────────────────

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "phone"      TEXT,
  ADD COLUMN IF NOT EXISTS "country"    TEXT,
  ADD COLUMN IF NOT EXISTS "province"   TEXT,
  ADD COLUMN IF NOT EXISTS "bio"        TEXT,
  ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- ─── Travel preference columns on User ────────────────────────────────────────

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "travel_style"             "TravelStyle",
  ADD COLUMN IF NOT EXISTS "preferred_budget"         "BudgetRange",
  ADD COLUMN IF NOT EXISTS "preferred_transport"      "TransportType",
  ADD COLUMN IF NOT EXISTS "interests"                TEXT[]  NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS "preferred_regions"        TEXT[]  NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS "preferred_trip_duration"  INTEGER;
