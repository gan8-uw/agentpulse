-- One snapshot of the in-memory store. The app loads it on startup and
-- rewrites it on a timer, so in-place edits to campaigns and wallets persist.
CREATE TABLE IF NOT EXISTS app_state (
    id integer PRIMARY KEY CHECK (id = 1),
    data jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
);
