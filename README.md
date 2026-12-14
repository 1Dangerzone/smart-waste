# Smart Door-to-Door Waste Collection and Management System

BS Final Year Project. Residents request a garbage pickup from home, admins assign
collectors and watch progress, and collectors update each pickup's status.

| Part | Folder | Stack |
|---|---|---|
| Backend API | `backend/` | Django 5, Django REST Framework, JWT, MySQL (or SQLite) |
| Web app (resident + admin) | `web/` | React, TypeScript, Vite, Tailwind CSS |
| Android app (resident + collector) | `mobile/` | Flutter (next step) |

## 1. Run the backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate            # Windows   (macOS/Linux: source venv/bin/activate)
pip install -r requirements.txt
copy .env.example .env           # macOS/Linux: cp .env.example .env
```

Open `.env`:
- **Quick demo, no MySQL:** set `USE_SQLITE=true`
- **MySQL:** create a database named `smart_waste`, then fill `DB_USER` and `DB_PASSWORD`

```bash
python manage.py migrate
python manage.py seed_demo       # demo users + 60 requests
python manage.py runserver 0.0.0.0:8000
```

Run the tests: `python manage.py test apps`

On Windows, if `mysqlclient` fails to install, use `USE_SQLITE=true` for the demo.

## 2. Run the web app

```bash
cd web
npm install
copy .env.example .env           # VITE_API_URL=http://localhost:8000
npm run dev
```

Open http://localhost:5173

## Demo logins (password for all: `demo1234`)

| Role | Username |
|---|---|
| Admin | `admin` |
| Collector | `collector1` … `collector4` |
| Resident | `resident1` … `resident12` |

Django admin panel: http://localhost:8000/django-admin/ (login: `admin`)

## How a request moves

`pending` → (admin assigns) `assigned` → (collector) `on_the_way` → (collector) `collected`
A resident can cancel while `pending`. Every change is saved in the status history.

## API endpoints

| Method | Endpoint | Who | What |
|---|---|---|---|
| POST | `/api/auth/login/` | anyone | Returns access, refresh and the user (with role) |
| POST | `/api/auth/refresh/` | anyone | New access token |
| POST | `/api/auth/register/` | anyone | Resident signup |
| GET/PATCH | `/api/auth/me/` | logged in | Own profile |
| POST | `/api/requests/` | resident | New pickup request |
| GET | `/api/requests/?status=` | resident | Own requests |
| GET | `/api/requests/{id}/` | resident | Detail with status history |
| POST | `/api/requests/{id}/cancel/` | resident | Cancel while pending |
| GET | `/api/admin/requests/?status=&area=&search=&date_from=&date_to=&collector=` | admin | All requests |
| POST | `/api/admin/requests/{id}/assign/` `{collector_id}` | admin | Assign or reassign |
| POST | `/api/admin/requests/{id}/cancel/` | admin | Cancel |
| GET/POST/PATCH | `/api/admin/users/?role=` | admin | Manage residents and collectors |
| GET | `/api/admin/stats/` | admin | Dashboard numbers |
| GET | `/api/collector/requests/?date=` / `?scope=history` | collector | Own pickups |
| GET | `/api/collector/requests/{id}/` | collector | Detail |
| POST | `/api/collector/requests/{id}/status/` `{status, note}` | collector | `on_the_way` or `collected` |

Errors always come back as `{"error": {"code", "message", "fields"}}`.

## Code map (for explaining to judges)

- `backend/apps/accounts` – user model with roles, login/signup, admin user management
- `backend/apps/pickups/models.py` – pickup request and status history tables
- `backend/apps/pickups/workflow.py` – the only place status changes; checks who may do what
- `backend/apps/pickups/views.py` – API endpoints for residents, admins and collectors
- `backend/apps/pickups/management/commands/seed_demo.py` – demo data
- `web/src/components/ui` – shared design components (buttons, badges, drawer…)
- `web/src/pages` – login/signup, resident pages, admin pages
- `web/tailwind.config.js` – design tokens (colours, fonts, radius)
