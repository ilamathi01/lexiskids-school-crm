-- Idempotent baseline: safe on a fresh database and on an existing one created by Hibernate.
CREATE TABLE IF NOT EXISTS crm_auth_users (
    id            BIGSERIAL PRIMARY KEY,
    username      VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    role_name     VARCHAR(30)  NOT NULL,
    active        BOOLEAN      NOT NULL DEFAULT TRUE,
    full_name     VARCHAR(150)
);

CREATE TABLE IF NOT EXISTS crm_otp_verifications (
    id                    BIGSERIAL PRIMARY KEY,
    email                 VARCHAR(254) NOT NULL UNIQUE,
    otp_hash              VARCHAR(64)  NOT NULL,
    expires_at            TIMESTAMP(6) NOT NULL,
    attempts              INTEGER      NOT NULL DEFAULT 0,
    verified              BOOLEAN      NOT NULL DEFAULT FALSE,
    pending_full_name     VARCHAR(150),
    pending_password_hash VARCHAR(100),
    pending_role          VARCHAR(30)
);

CREATE TABLE IF NOT EXISTS password_reset_otp (
    id         BIGSERIAL PRIMARY KEY,
    email      VARCHAR(255) NOT NULL UNIQUE,
    otp_hash   VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP(6) NOT NULL,
    attempts   INTEGER      NOT NULL,
    verified   BOOLEAN      NOT NULL
);
