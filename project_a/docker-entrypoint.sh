#!/bin/sh
set -e

# Celery workers share the image but must not migrate in parallel with the web.
if [ "$1" = "celery" ]; then
    exec "$@"
fi

echo "Applying migrations..."
python manage.py migrate --noinput

echo "Collecting static files..."
python manage.py collectstatic --noinput

# Hosting without shell access (Render free plan): create the admin from
# DJANGO_SUPERUSER_USERNAME / _EMAIL / _PASSWORD. "|| true": it already exists.
if [ -n "$DJANGO_SUPERUSER_USERNAME" ]; then
    python manage.py createsuperuser --noinput || true
fi

# Demo data for an empty database; seed_league refuses to run twice.
if [ "$SEED_DEMO_DATA" = "1" ]; then
    python manage.py seed_league || true
fi

exec "$@"
