#!/bin/sh
set -e
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres <<-EOSQL
    CREATE DATABASE identity OWNER "$POSTGRES_USER";
    CREATE DATABASE student OWNER "$POSTGRES_USER";
    CREATE DATABASE attendance OWNER "$POSTGRES_USER";
EOSQL
