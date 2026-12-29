-- Apply before deploying the PayPal subscription handlers.
CREATE TABLE IF NOT EXISTS paypal_checkout_locks (
  email TEXT NOT NULL,
  feature_key TEXT NOT NULL,
  owner TEXT NOT NULL,
  lease_until INTEGER NOT NULL,
  request_id TEXT NOT NULL,
  plan TEXT NOT NULL,
  PRIMARY KEY(email, feature_key)
);
