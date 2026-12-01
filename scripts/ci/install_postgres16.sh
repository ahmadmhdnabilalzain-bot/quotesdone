#!/usr/bin/env bash
# Postgres 16 on a GitHub-hosted runner, for scripts/db/local_pg16.mjs (the local database the rolled-back rehearsals run on).
# it_engineer, 1 Dec 2026: the Ubuntu 26.04 runner image has no Postgres 16 at /usr/lib/postgresql/16/bin. The distribution's own package is
# tried first, then the PostgreSQL project's apt repository. The package starts a default cluster of its own; nothing here uses it.
set -euo pipefail
[ -x /usr/lib/postgresql/16/bin/initdb ] && { echo "postgres 16 already present"; exit 0; }
sudo apt-get update -qq
if ! sudo apt-get install -y -qq postgresql-16 >/dev/null 2>&1; then
  sudo apt-get install -y -qq postgresql-common
  sudo /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh -y
  sudo apt-get install -y -qq postgresql-16
fi
test -x /usr/lib/postgresql/16/bin/initdb
echo "postgres 16 installed"
