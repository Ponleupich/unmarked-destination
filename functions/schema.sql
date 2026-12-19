-- Business listing applications sent from site/partners.html through functions/api/apply.js.
-- Run this once in the Cloudflare D1 console (steps in docs/PARTNERS.md). Running it again is safe.
-- This table holds personal data: never copy it into the git repository, data/*.json, docs/ or screenshots.
-- Keep rows only as long as needed: rejected or unanswered applications are deleted within 6 months
-- (privacy policy). The clean-up query is at the bottom.

CREATE TABLE IF NOT EXISTS applications (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  status           TEXT NOT NULL DEFAULT 'new'
                   CHECK (status IN ('new', 'contacted', 'accepted', 'rejected', 'withdrawn')),
  decided_at       TEXT,                 -- set when status becomes accepted, rejected or withdrawn
  business_name    TEXT NOT NULL,
  business_type    TEXT NOT NULL,        -- a pois type from docs/DATA.md, or 'other'
  province         TEXT NOT NULL,        -- one of the 25 names
  location         TEXT NOT NULL,        -- map link, coordinates or address, as typed
  contact_name     TEXT NOT NULL,
  phone            TEXT NOT NULL DEFAULT '',
  telegram         TEXT NOT NULL DEFAULT '',
  email            TEXT NOT NULL DEFAULT '',
  website          TEXT NOT NULL DEFAULT '',
  offer            TEXT NOT NULL,
  languages        TEXT NOT NULL DEFAULT '',
  interests        TEXT NOT NULL DEFAULT '', -- comma-separated: listing, featured, rest-stop, rental-referrals, tours
  consent_at       TEXT NOT NULL,        -- when they ticked the consent box
  privacy_version  TEXT NOT NULL,        -- date of the privacy policy they agreed to
  owner_notes      TEXT NOT NULL DEFAULT '' -- your notes: call made, visit date, decision
);

CREATE INDEX IF NOT EXISTS applications_status ON applications (status, created_at);

-- Useful queries (copy one at a time into the D1 console):
--
-- New applications, newest first:
--   SELECT id, created_at, business_name, business_type, province, contact_name, phone, telegram, email
--   FROM applications WHERE status = 'new' ORDER BY created_at DESC;
--
-- Everything about one application:
--   SELECT * FROM applications WHERE id = 1;
--
-- Mark one as contacted, accepted or rejected (change the id and the words):
--   UPDATE applications SET status = 'rejected', decided_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now'),
--          owner_notes = 'Closed for renovation' WHERE id = 1;
--
-- Monthly clean-up: delete rejected and withdrawn applications decided more than 6 months ago,
-- and new or contacted ones that have waited more than 6 months:
--   DELETE FROM applications
--   WHERE (status IN ('rejected', 'withdrawn') AND decided_at < strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-6 months'))
--      OR (status IN ('new', 'contacted') AND created_at < strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-6 months'));
