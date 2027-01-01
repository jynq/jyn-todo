#!/bin/sh
# Checks access rules and merging on a local database with all migrations applied. Everything is rolled back.
psql "${DATABASE_URL:-postgresql://postgres:postgres@127.0.0.1:54322/postgres}" -q -v ON_ERROR_STOP=1 -f "$(dirname "$0")/database.sql"
