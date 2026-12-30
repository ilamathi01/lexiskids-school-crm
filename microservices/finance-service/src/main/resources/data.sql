CREATE TABLE IF NOT EXISTS finance_service.crm_private_files (
    id UUID PRIMARY KEY,
    owner_name VARCHAR(100) NOT NULL,
    file_kind VARCHAR(20) NOT NULL,
    object_key VARCHAR(255) NOT NULL,
    inline_preview BOOLEAN NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);
