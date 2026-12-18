#!/bin/sh
# Free hosting has no separate background workers, so there the Celery worker
# runs in the same container as Gunicorn. Locally docker compose runs it apart.
if [ "$RUN_CELERY_IN_WEB" = "1" ]; then
    celery -A config worker -l info -Q analytics --concurrency 1 &
fi

exec gunicorn config.wsgi:application --bind 0.0.0.0:${PORT:-8001} \
    --workers ${WEB_CONCURRENCY:-2} --access-logfile -
