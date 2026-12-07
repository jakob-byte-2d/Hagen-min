#!/usr/bin/env bash
# Kjører migreringene og tilgangstestene mot en tom, lokal Postgres.
# Krever psql og en kjørende Postgres. Bruker PGHOST, PGPORT og PGUSER.
# Eksempel: PGHOST=/tmp PGPORT=5432 PGUSER=postgres supabase/tests/kjor.sh
set -euo pipefail
cd "$(dirname "$0")/../.."

DB=hagen_test
psql -q -d postgres -c "drop database if exists $DB" -c "create database $DB"
for rolle in anon authenticated service_role; do
  psql -q -d postgres -c "drop role if exists $rolle" 2>/dev/null || true
done

psql -q -v ON_ERROR_STOP=1 -d $DB -f supabase/tests/etterligning.sql
for fil in supabase/migrations/*.sql; do
  echo "Migrering: $fil"
  psql -q -v ON_ERROR_STOP=1 -d $DB -f "$fil"
done
psql -v ON_ERROR_STOP=1 -d $DB -f supabase/tests/tilgang.sql
