-- Enable required PostgreSQL extensions.
-- Must run first — downstream migrations depend on gen_random_uuid().

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
