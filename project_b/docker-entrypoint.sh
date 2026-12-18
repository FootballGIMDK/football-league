#!/bin/sh
set -e

# Celery workers share the image but must not migrate in parallel with the web.
if [ "$1" = "celery" ]; then
    exec "$@"
fi

# On hosting ProjectB shares one PostgreSQL instance with ProjectA but lives in its
# own schema (DATABASE_URL has ?options=-c search_path=analytics). Create it once.
if [ -n "$DB_SCHEMA" ]; then
    python manage.py shell -c "from django.db import connection; connection.cursor().execute('CREATE SCHEMA IF NOT EXISTS $DB_SCHEMA')"
fi

python manage.py migrate --noinput
python manage.py collectstatic --noinput

exec "$@"
