-- Durable outbox for lifecycle effects that will be connected to the relevant Cloudflare apps later.
-- Events remain pending until a consumer is implemented; nothing is dispatched to the legacy Worker.
CREATE TABLE IF NOT EXISTS customer_lifecycle_events (
  id TEXT PRIMARY KEY NOT NULL,
  event_type TEXT NOT NULL,
  document_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','processed','failed')),
  created_at_ms INTEGER NOT NULL,
  processed_at_ms INTEGER,
  last_error TEXT
);
CREATE INDEX IF NOT EXISTS idx_customer_lifecycle_pending
  ON customer_lifecycle_events(status, created_at_ms);