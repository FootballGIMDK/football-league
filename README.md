# Football League — фінальний проєкт Python Pro with AI

Сайт аматорської футбольної ліги: сезони, команди, склади, календар, результати,
турнірна таблиця й бомбардири. Проєкт складається з двох Django-сервісів, які
спілкуються через REST API:

- **ProjectA (`project_a/`)** — основний сайт ліги: веб-інтерфейс, адмінка, REST API, JWT.
- **ProjectB (`project_b/`)** — сервіс аналітики. Отримує результати зіграних матчів
  від ProjectA і рахує статистику: голи за матч, відсоток перемог удома й у гостях,
  статистику команд.

## Архітектура

```mermaid
flowchart LR
    spa([React SPA<br/>Vite + TS]) -->|/api| front[NGINX frontend]
    front --> webA
    user([Браузер / API-клієнт]) --> nginx[NGINX]
    nginx -->|/static, /media| files[(static / media)]
    nginx --> webA[ProjectA<br/>Django + Gunicorn]
    webA --> dbA[(PostgreSQL<br/>league)]
    webA -->|кеш, черга| redis[(Redis)]
    redis --> workerA[Celery worker A]
    workerA -->|POST /api/v1/results/<br/>X-Service-Token| webB[ProjectB<br/>Analytics API]
    webA -->|GET /api/v1/stats/...<br/>timeout + fallback| webB
    webB --> dbB[(PostgreSQL<br/>analytics)]
    webB -->|кеш, черга| redis
    redis --> workerB[Celery worker B]
    webA -.->|помилки| sentry[(Sentry)]
    webB -.-> sentry
```

Як результат матчу потрапляє в аналітику:
1. Організатор у адмінці чи через API ставить матчу статус «Завершено».
2. Спрацьовує сигнал `post_save`. Він робить дві речі:
   - скидає кеш турнірної таблиці;
   - після коміту транзакції (`transaction.on_commit`) ставить у чергу Celery-задачу `push_match_result`.
3. Worker надсилає результат у ProjectB. Якщо ProjectB недоступний (таймаут або 5xx),
   задача повторюється з експоненційною затримкою, до 8 разів. Відповідь 4xx не повторюється,
   а записується в лог як помилка. Повтор безпечний, бо ProjectB робить upsert за id матчу.
4. ProjectB зберігає результат, і його Celery-задача перераховує закешовану статистику.
5. Сторінка «Аналітика» в ProjectA запитує ProjectB з таймаутом і кешує відповідь на 60 секунд.
   Якщо ProjectB лежить, сторінка все одно відкривається, а замість даних показує попередження.

## Можливості

- **Публічні сторінки:**
  - турнірна таблиця, календар по турах, команди зі складами;
  - матч із голами, бомбардири, аналітика;
  - українська й англійська (`/uk/`, `/en/`), переклади в `locale/uk`.
- **Користувачі:** Custom User (`AbstractUser` + позиція, номер, телефон, фото),
  реєстрація, логін, логаут, профіль.
- **Ролі (групи створюються data migration):**

  | Роль | Як отримує | Що може |
  |---|---|---|
  | Гість | без входу | таблиця, календар, команди, матчі, бомбардири |
  | Гравець (Players) | автоматично при реєстрації (сигнал) | профіль, заявка в команду |
  | Капітан (Captains) | `Team.captain`; група синхронізується сигналом на `Team` | приймає/відхиляє заявки **своєї** команди з номером, заявляє команду на сезон |
  | Адмін ліги (Organizers, `is_staff`) | призначає суперюзер | усі заявки й команди, підтверджує внески, адмінка ліги (add/change/delete) |
  | Суперюзер | `createsuperuser` | усе, зокрема користувачі й групи |

  Права на рівні об'єкта: `IsCaptainOrLeagueAdmin.has_object_permission` (`apps/api/permissions.py`).
  Правила ліги (номер не зайнятий, заявку розглядають один раз, `select_for_update`) у `apps/league/services.py`.
- **CBV з наслідуванням:** власний `SeasonMixin`, `LoginRequiredMixin`, `DetailView` за slug.
- **REST API ProjectA `/api/v1/`:**
  - JWT (simplejwt), Swagger на `/api/v1/docs/`;
  - django-filter, пошук, сортування, пагінація, throttling.
- **React SPA (`frontend/`):**
  - Vite + TypeScript + React Router, власний дизайн на Tailwind CSS (шрифти Unbounded і Onest);
  - сторінки: таблиця з формою команд, календар, команди, матч із хронологією голів,
    бомбардири, вхід і реєстрація, кабінет гравця, заявка в команду (вибір → підтвердження → готово);
  - стан авторизації в Zustand (токени зберігаються в localStorage);
  - API-шар на axios: interceptor додає `Bearer`-токен, а на 401 один раз оновлює access
    через refresh-токен і повторює запит;
  - вхід через Google: кнопка Google Identity Services → `POST /api/v1/auth/google/`,
    бекенд перевіряє ID-токен і видає наш JWT;
  - дві мови, українська й англійська: react-i18next, словники `src/locales/uk.json` і `en.json`,
    перемикач UK/EN (вибір зберігається). Мова йде на бекенд у заголовку `Accept-Language`,
    і Django (`LocaleMiddleware` + gettext) повертає помилки API тією ж мовою;
  - production-збірка роздається NGINX у власному контейнері, `/api` проксіюється на web_a.
- **Кеш (Redis):** турнірна таблиця з інвалідацією через сигнали, відповіді ProjectB,
  статистика в ProjectB.
- **Celery:** відправка результатів у ProjectB (retry + backoff), перерахунок статистики в ProjectB.
- **Цілісність даних:**
  - у БД: `CheckConstraint`, `UniqueConstraint` (зокрема умовний), `PROTECT`;
  - у моделях: `clean()`, який викликається і в адмінці, і в API.

## Стек

Python 3.12 · Django 5.2 · DRF · simplejwt · drf-spectacular · PostgreSQL 16 · Redis 7 ·
Celery 5 · Gunicorn · NGINX · WhiteNoise · Sentry · Docker Compose · pytest · ruff ·
GitHub Actions · Render · React 19 · TypeScript · Vite · React Router · Zustand · axios ·
Tailwind CSS 4 · i18next · Vitest

## Швидкий старт (Docker Compose)

```bash
cp .env.example .env
docker compose up -d --build
docker compose exec web_a python manage.py seed_league      # демо-дані
docker compose exec web_a python manage.py createsuperuser
```

Піднімаються 9 контейнерів:
- frontend (React SPA у NGINX);
- nginx;
- web_a + worker_a;
- web_b + worker_b;
- db_a, db_b (кожен сервіс має свою базу);
- redis.

| Що | URL |
|---|---|
| React SPA | http://localhost:3000/ |
| Сайт на шаблонах Django (через NGINX) | http://localhost:8000/uk/ |
| Адмінка | http://localhost:8000/uk/admin/ |
| Swagger ProjectA | http://localhost:8000/api/v1/docs/ |
| Swagger ProjectB | http://localhost:8001/api/v1/docs/ |
| Health check | `/health/` в обох сервісах |

`seed_league` створює:
- 8 команд і 64 гравців, капітан кожної команди — останній гравець складу;
- адмін ліги `league_admin` (вкладка «Ліга» в кабінеті), пароль у всіх `player12345`;
- внесок останньої команди не сплачено, щоб було що підтвердити;
- сезон із 28 матчами за круговою системою.

Частина матчів уже зіграна, і їхні результати автоматично йдуть у ProjectB. Якщо треба
надіслати всі результати ще раз: `docker compose exec web_a python manage.py sync_analytics`.

## Локальна розробка без Docker

Без `DATABASE_URL` використовується SQLite. Без `REDIS_URL` кеш живе в пам'яті,
а Celery-задачі не виконуються.

```bash
python3.12 -m venv .venv
.venv/bin/pip install -r project_a/requirements-dev.txt -r project_b/requirements-dev.txt
cd project_a && ../.venv/bin/python manage.py migrate && ../.venv/bin/python manage.py seed_league
../.venv/bin/python manage.py runserver
```

Розробка фронтенду з гарячим перезавантаженням (API береться з Docker на :8000):

```bash
cd frontend && npm install && npm run dev      # http://localhost:5173
```

### Вхід через Google

1. Google Cloud Console → APIs & Services → Credentials → **Create OAuth client ID** → Web application.
2. Authorized JavaScript origins: `http://localhost:5173`, `http://localhost:3000`
   і адреса продакшен-фронтенду.
3. Client ID записати в `.env` як `GOOGLE_CLIENT_ID=...` і перезапустити web_a.

Без `GOOGLE_CLIENT_ID` кнопка Google просто не показується.

## Тести та лінтер

```bash
cd project_a && ../.venv/bin/pytest      # 111 тестів: unit, integration (A→B з mock), API, ролі, Google
cd frontend && npm test                  # 18 тестів Vitest: interceptor, store, i18n, утиліти, таблиця
cd project_b && ../.venv/bin/pytest      # 8 тестів API аналітики
.venv/bin/ruff check . && .venv/bin/ruff format --check .
```

Покриття коду ~98%.

CI (`.github/workflows/ci.yml`) на кожен push запускає:
- ruff;
- тести обох сервісів на PostgreSQL (покриття не нижче 70%);
- перевірку, що немає незгенерованих міграцій;
- typecheck, тести й збірку фронтенду;
- збірку трьох Docker-образів.

## API

**ProjectA** (`/api/v1/`):

| Endpoint | Що |
|---|---|
| `POST /auth/register/`, `/auth/token/`, `/auth/token/refresh/` | реєстрація, JWT |
| `POST /auth/google/` | вхід через Google: ID-токен Google → наш JWT |
| `GET /auth/config/` | публічні налаштування для SPA (Google client ID) |
| `GET/PATCH /me/` | мій профіль |
| `GET/POST /me/memberships/` | мої команди / заявка в команду (статус pending) |
| `/seasons/`, `/seasons/{id}/standings/`, `/seasons/{id}/top-scorers/` | сезони, таблиця, бомбардири |
| `/teams/`, `/teams/{slug}/players/` | команди, склад |
| `/matches/?season=&status=&round=&team=<slug>` | матчі з фільтрами |
| `/goals/` | голи |
| `GET /applications/?status=` | заявки в команди: капітан бачить свої, адмін ліги всі |
| `POST /applications/{id}/approve/` `{"number": 7}`, `POST /applications/{id}/reject/` | прийняти чи відхилити заявку |
| `GET/POST /season-entries/` | заявки команд на активний сезон і стан внеску |
| `POST /season-entries/{id}/confirm-payment/` | адмін ліги підтверджує оплату внеску |

Читати може будь-хто, змінювати лише група Organizers (`DjangoModelPermissionsOrAnonReadOnly`).
Документація API (`/api/v1/docs/`, `/api/v1/schema/`) лише для `is_staff`: Swagger спершу просить увійти в адмінку
(`staff_member_required`), схема без прав відповідає 401/403. Посилання на неї й на адмінку бачить тільки staff.
Заявки й внески мають власні права: капітан діє лише в межах своєї команди.

```bash
curl -X POST localhost:8000/api/v1/auth/token/ -d "username=player_1&password=player12345"
curl localhost:8000/api/v1/me/ -H "Authorization: Bearer <access>"
```

**ProjectB** (`/api/v1/`):

| Endpoint | Що |
|---|---|
| `POST /results/` | прийняти результат (лише з заголовком `X-Service-Token`, ідемпотентно) |
| `GET /results/` | отримані результати |
| `GET /stats/summary/?season=` | підсумки: голи, середні значення, % перемог |
| `GET /stats/teams/?season=` | статистика команд |

## Деплой (Render)

`render.yaml` — це Blueprint, який описує:
- обидва сервіси;
- React SPA як статичний сайт (`football-league-web`);
- PostgreSQL (ProjectB використовує окрему схему `analytics`);
- Redis (Key Value).

1. Render → **New → Blueprint** → вибрати цей репозиторій.
2. Ввести `DJANGO_SUPERUSER_PASSWORD` (і за бажанням `SENTRY_DSN`).

На безкоштовному тарифі немає окремих background workers, тому там Celery worker
запускається в тому ж контейнері, що й Gunicorn (`RUN_CELERY_IN_WEB=1`, див. `start-web.sh`).

Під час старту контейнер:
- застосовує міграції;
- збирає статику;
- створює адміна;
- заповнює демо-дані.

### Фронтенд

Основний варіант — Render static site з того ж Blueprint: Render збирає `frontend/`
і роздає `dist/`. Запити `/api/*` переписуються (rewrite) на бекенд, решта шляхів
віддає `index.html` для React Router. Браузер бачить один домен, тому CORS не потрібен.
`PUBLIC_BACKEND_URL` на бекенді каже SPA, куди вести посилання на адмінку й Swagger.

Запасний варіант — Vercel: `frontend/vercel.json` робить те саме.

## Моніторинг

Задай `SENTRY_DSN`, і помилки обох сервісів підуть у Sentry. Логи пишуться в stdout:
запити Gunicorn, відправка результатів, повтори задач.

## Структура

```
nginx/nginx.conf         reverse proxy, роздача static/media
project_a/
├── config/              settings base/development/production/test, celery.py
├── apps/users/          Custom User, сигнал, реєстрація і профіль
├── apps/league/         моделі, адмінка, views, selectors (таблиця + кеш),
│                        services (round robin), analytics_client, tasks, signals
├── apps/api/            DRF: serializers, viewsets, filters, JWT, Swagger
├── locale/uk/           переклади
└── templates/           Bootstrap 5
frontend/
├── src/api/             axios-клієнт з interceptors, типи, ендпоінти
├── src/store/           Zustand (авторизація)
├── src/pages/           сторінки SPA, src/components/ — спільні компоненти
├── Dockerfile           Node build → NGINX
└── vercel.json          деплой на Vercel
project_b/
├── config/              settings, celery.py
└── apps/analytics/      MatchResult, stats (кеш), tasks, API з токеном сервісу
render.yaml              деплой
```
