# Bookstore — фінальний проєкт Python Pro with AI

Два Django-сервіси, що спілкуються через REST API:

- **project_a** — книжковий інтернет-магазин (каталог, користувачі, кошик, замовлення, оплата).
- **project_b** — додатковий сервіс (warehouse) — *буде додано*.

## Стек

Django 5.2 · PostgreSQL 16 · Redis 7 · Gunicorn · Docker Compose
(далі: DRF, JWT, Celery, NGINX, Sentry, GitHub Actions)

## Швидкий старт (Docker)

```bash
cp .env.example .env
docker compose up -d --build
docker compose exec web_a python manage.py createsuperuser
```

- Каталог: http://localhost:8000/uk/ (англійською: `/en/`)
- Адмінка: http://localhost:8000/uk/admin/
- Health check: http://localhost:8000/health/

## Локальна розробка без Docker

Без `DATABASE_URL` проєкт використовує SQLite.

```bash
python3.12 -m venv .venv
.venv/bin/pip install -r project_a/requirements-dev.txt
cd project_a
../.venv/bin/python manage.py migrate
../.venv/bin/python manage.py runserver
```

## Тести та лінтер

```bash
cd project_a && ../.venv/bin/pytest
.venv/bin/ruff check . && .venv/bin/ruff format --check .
```

## Структура project_a

```
project_a/
├── config/settings/   base / development / production / test
├── apps/users/        Custom User, групи Customers і Managers
├── apps/catalog/      Book, Category, CBV каталогу
└── templates/         Bootstrap 5
```
