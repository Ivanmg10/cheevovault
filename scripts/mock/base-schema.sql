-- Rebuilt from application reads and writes for the in-memory mock only.
-- This is not production DDL. Later columns belong to the migrations.
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  email TEXT UNIQUE,
  password TEXT,
  theme TEXT NOT NULL DEFAULT 'dark',
  admin BOOLEAN NOT NULL DEFAULT false,
  avatar TEXT,
  raid TEXT UNIQUE,
  rausername TEXT,
  "raUser" JSONB,
  favorite_game JSONB,
  location TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
