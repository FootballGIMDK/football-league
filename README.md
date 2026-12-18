# Football League — фінальний проєкт Python Pro with AI

Сайт аматорської футбольної ліги: сезони, команди, склади, календар, результати,
турнірна таблиця і бомбардири. Є веб-інтерфейс, адмінка для організаторів і REST API.

## Можливості

- **Публічні сторінки:** турнірна таблиця, календар по турах, команди зі складами,
  сторінка матчу з голами, бомбардири. Мови: українська та англійська (`/uk/`, `/en/`).
- **Користувачі:** Custom User (`AbstractUser` + позиція, номер, телефон, фото),
  реєстрація, логін/логаут, профіль.
- **Ролі (групи з data migration):**
  - Players: кожен новий користувач, додається сигналом `post_save`.
  - Captains: капітани команд.
  - Organizers: керують лігою в адмінці та через API (права add/change/delete).
- **Адмінка:** inline-и, фільтри, пошук, `list_select_related`, дія «Approve».
- **REST API `/api/v1/`:**
  - DRF + JWT (simplejwt) + Swagger (`/api/v1/docs/`);
  - фільтри (django-filter), пошук, сортування, пагінація, throttling.
- **Цілісність даних:**
  - на рівні БД: `CheckConstraint`, `UniqueConstraint` (зокрема умовний),
    `on_delete=PROTECT`;
  - на рівні моделей: `clean()`, який викликається і в адмінці, і в API.

## Стек

Python 3.12 · Django 5.2 · DRF · PostgreSQL 16 · Redis 7 · Gunicorn · WhiteNoise ·
Docker Compose · pytest + factory-boy · ruff · GitHub Actions · Render

## Швидкий старт (Docker)

```bash
cp .env.example .env
docker compose up -d --build
docker compose exec web_a python manage.py seed_league      # демо-дані
docker compose exec web_a python manage.py createsuperuser
```

| Що | URL |
|---|---|
| Сайт | http://localhost:8000/uk/ |
| Адмінка | http://localhost:8000/uk/admin/ |
| Swagger | http://localhost:8000/api/v1/docs/ |
| Health check | http://localhost:8000/health/ |

`seed_league` створює 8 команд, 64 гравців (пароль `player12345`), сезон і
28 матчів за круговою системою. Частина матчів уже зіграна, з голами.

## Локальна розробка без Docker

Без `DATABASE_URL` проєкт використовує SQLite.

```bash
python3.12 -m venv .venv
.venv/bin/pip install -r project_a/requirements-dev.txt
cd project_a
../.venv/bin/python manage.py migrate
../.venv/bin/python manage.py seed_league
../.venv/bin/python manage.py runserver
```

## Тести та лінтер

```bash
cd project_a && ../.venv/bin/pytest          # 62 тести, coverage ~98%
.venv/bin/ruff check . && .venv/bin/ruff format --check .
```

CI (`.github/workflows/ci.yml`) на кожен push запускає:
- ruff;
- pytest на PostgreSQL;
- перевірку, що немає незгенерованих міграцій;
- збірку Docker-образу.

## API коротко

```bash
# отримати токени
curl -X POST localhost:8000/api/v1/auth/token/ -d "username=player_1&password=player12345"
# захищений endpoint
curl localhost:8000/api/v1/me/ -H "Authorization: Bearer <access>"
```

| Endpoint | Що |
|---|---|
| `POST /auth/register/`, `/auth/token/`, `/auth/token/refresh/` | реєстрація, JWT |
| `GET/PATCH /me/` | мій профіль |
| `/seasons/`, `/seasons/{id}/standings/`, `/seasons/{id}/top-scorers/` | сезони, таблиця, бомбардири |
| `/teams/`, `/teams/{slug}/players/` | команди, склад |
| `/matches/?season=&status=&round=&team=<slug>` | матчі з фільтрами |
| `/goals/` | голи |

Читати може будь-хто. Змінювати можуть лише користувачі з правами моделі, тобто група
Organizers (`DjangoModelPermissionsOrAnonReadOnly`).

## Деплой (Render)

У корені лежить `render.yaml` (Blueprint), який описує Docker web service і PostgreSQL.
1. Render → **New → Blueprint** → вибрати цей репозиторій.
2. Ввести `DJANGO_SUPERUSER_PASSWORD`.

Під час старту контейнер робить таке:
- застосовує міграції;
- збирає статику;
- створює адміна;
- заповнює демо-дані, якщо база порожня.

## Структура

```
project_a/
├── config/settings/     base / development / production / test
├── apps/users/          Custom User, сигнал, реєстрація і профіль
├── apps/league/         моделі ліги, адмінка, selectors (таблиця), views, seed_league
│   ├── services.py      генерація календаря (round robin)
│   └── selectors.py     запити на читання: таблиця, бомбардири
├── apps/api/            DRF: serializers, viewsets, filters, JWT, Swagger
└── templates/           Bootstrap 5
docs/DEFENCE.md          питання до захисту з відповідями
```
