-- Private file metadata (object keys in S3); owner_name/file_kind scope lookups. No foreign keys: owners live in other services.
CREATE TABLE IF NOT EXISTS crm_private_files (
    id UUID PRIMARY KEY,
    owner_name VARCHAR(100) NOT NULL,
    file_kind VARCHAR(20) NOT NULL,
    object_key VARCHAR(255) NOT NULL,
    inline_preview BOOLEAN NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);
