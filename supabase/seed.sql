-- ============================================================
-- Lunaby — Seed Data
-- Run this in your Supabase SQL Editor to populate the app
-- with sample stories and test accounts.
-- ============================================================

-- ── Test Parent Accounts ──────────────────────────────────────────────────────
-- Create these via Supabase Auth (Dashboard → Auth → Users → Invite user),
-- then insert the matching parent_accounts rows below using the generated UUID.
--
-- Test credentials:
--   parent1@lunaby.test / TestPass123!
--   parent2@lunaby.test / TestPass123!
--
-- After creating the Auth users, replace the UUIDs below with the real ones.

-- INSERT INTO parent_accounts (id, email, subscription_tier) VALUES
--   ('00000000-0000-0000-0000-000000000001', 'parent1@lunaby.test', 'free'),
--   ('00000000-0000-0000-0000-000000000002', 'parent2@lunaby.test', 'premium')
-- ON CONFLICT (id) DO NOTHING;


-- ── Sample Stories ────────────────────────────────────────────────────────────
-- 12 published stories across all moods and age bands.
-- audio_tracks and illustrations use placeholder JSON — replace with real URLs.

INSERT INTO stories
  (id, title, mood, age_band, duration_seconds, status, cover_url,
   audio_tracks, illustrations, is_free, created_at, updated_at)
VALUES

  -- DREAMER (ages 1–3) ──────────────────────────────────────────────────────

  ('story-001',
   'The Sleepy Little Cloud',
   'dreamy_sleepy', 'dreamer', 480,
   'published',
   'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400',
   '[{"lang":"en","url":"https://cdn.lunaby.app/audio/story-001-en.aac"}]',
   '[]', true,
   now() - interval '10 days', now() - interval '10 days'),

  ('story-002',
   'Bunny''s Cozy Burrow',
   'cozy_calm', 'dreamer', 420,
   'published',
   'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400',
   '[{"lang":"en","url":"https://cdn.lunaby.app/audio/story-002-en.aac"}]',
   '[]', true,
   now() - interval '9 days', now() - interval '9 days'),

  ('story-003',
   'Moonbeam the Firefly',
   'magical_dreams', 'dreamer', 540,
   'published',
   'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=400',
   '[{"lang":"en","url":"https://cdn.lunaby.app/audio/story-003-en.aac"}]',
   '[]', true,
   now() - interval '8 days', now() - interval '8 days'),

  -- EXPLORER (ages 4–6) ─────────────────────────────────────────────────────

  ('story-004',
   'Captain Fox and the Map of Stars',
   'magical_dreams', 'explorer', 720,
   'published',
   'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=400',
   '[{"lang":"en","url":"https://cdn.lunaby.app/audio/story-004-en.aac"}]',
   '[]', true,
   now() - interval '7 days', now() - interval '7 days'),

  ('story-005',
   'The Giggling Garden',
   'giggles', 'explorer', 600,
   'published',
   'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=400',
   '[{"lang":"en","url":"https://cdn.lunaby.app/audio/story-005-en.aac"}]',
   '[]', false,
   now() - interval '6 days', now() - interval '6 days'),

  ('story-006',
   'Whisper the Kind Wolf',
   'brave_kind', 'explorer', 660,
   'published',
   'https://images.unsplash.com/photo-1474511320723-9a56873867b5?w=400',
   '[{"lang":"en","url":"https://cdn.lunaby.app/audio/story-006-en.aac"}]',
   '[]', true,
   now() - interval '5 days', now() - interval '5 days'),

  ('story-007',
   'Owl''s Nature Walk',
   'nature_animals', 'explorer', 690,
   'published',
   'https://images.unsplash.com/photo-1509021436665-8f07dbf5bf1d?w=400',
   '[{"lang":"en","url":"https://cdn.lunaby.app/audio/story-007-en.aac"}]',
   '[]', false,
   now() - interval '4 days', now() - interval '4 days'),

  ('story-008',
   'Dreams of the Deep Ocean',
   'dreamy_sleepy', 'explorer', 750,
   'published',
   'https://images.unsplash.com/photo-1559825481-12a05cc00344?w=400',
   '[{"lang":"en","url":"https://cdn.lunaby.app/audio/story-008-en.aac"}]',
   '[]', false,
   now() - interval '3 days', now() - interval '3 days'),

  -- ADVENTURER (ages 7–10) ──────────────────────────────────────────────────

  ('story-009',
   'The Dragon Who Learned to Listen',
   'brave_kind', 'adventurer', 900,
   'published',
   'https://images.unsplash.com/photo-1520095972714-909e91b038e5?w=400',
   '[{"lang":"en","url":"https://cdn.lunaby.app/audio/story-009-en.aac"}]',
   '[]', true,
   now() - interval '2 days', now() - interval '2 days'),

  ('story-010',
   'The Lost Kingdom Under the Mountain',
   'magical_dreams', 'adventurer', 1080,
   'published',
   'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=400',
   '[{"lang":"en","url":"https://cdn.lunaby.app/audio/story-010-en.aac"}]',
   '[]', false,
   now() - interval '1 day', now() - interval '1 day'),

  ('story-011',
   'The Forest''s Sleepy Secret',
   'nature_animals', 'adventurer', 840,
   'published',
   'https://images.unsplash.com/photo-1448375240586-882707db888b?w=400',
   '[{"lang":"en","url":"https://cdn.lunaby.app/audio/story-011-en.aac"}]',
   '[]', true,
   now() - interval '12 hours', now() - interval '12 hours'),

  ('story-012',
   'Laughter at the End of the Universe',
   'giggles', 'adventurer', 780,
   'published',
   'https://images.unsplash.com/photo-1464802686167-b939a6910659?w=400',
   '[{"lang":"en","url":"https://cdn.lunaby.app/audio/story-012-en.aac"}]',
   '[]', false,
   now(), now())

ON CONFLICT (id) DO UPDATE SET
  title            = excluded.title,
  mood             = excluded.mood,
  age_band         = excluded.age_band,
  duration_seconds = excluded.duration_seconds,
  status           = excluded.status,
  cover_url        = excluded.cover_url,
  audio_tracks     = excluded.audio_tracks,
  is_free          = excluded.is_free,
  updated_at       = now();
