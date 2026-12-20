-- Indexes for the customer API. This migration is not applied yet.
CREATE INDEX IF NOT EXISTS idx_customer_artisans_active_category_commune
  ON artisans(active, category_id, commune);
CREATE INDEX IF NOT EXISTS idx_customer_requests_client_created
  ON service_requests(client_id, created_at_ms DESC);
CREATE INDEX IF NOT EXISTS idx_customer_quotes_request_created
  ON service_quotes(request_id, created_at_ms DESC);
CREATE INDEX IF NOT EXISTS idx_customer_reviews_client_created
  ON reviews(client_id, created_at_ms DESC);
CREATE INDEX IF NOT EXISTS idx_customer_favorites_user_created
  ON favorites(user_id, created_at_ms DESC);
CREATE INDEX IF NOT EXISTS idx_customer_notifications_recipient_created
  ON notifications(recipient_id, created_at_ms DESC);
CREATE INDEX IF NOT EXISTS idx_customer_achievements_artisan_created
  ON artisan_achievements(artisan_id, created_at_ms DESC);