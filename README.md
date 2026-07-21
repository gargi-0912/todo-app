# To-Do Task Manager

A full-stack task manager with JWT authentication.

- **Backend:** Django + Django REST Framework + `djangorestframework-simplejwt` + MySQL
- **Frontend:** React (Create React App) + React Router + Axios

## Features

- Register / log in / log out with JWT access + refresh tokens
- Access tokens auto-refresh in the background (silent retry on 401)
- Create, edit, complete, and delete tasks
- Tasks have title, description, priority (low/medium/high), and due date
- Tasks are scoped per user — everyone only sees their own
- Filter by Active / Completed / All, plus API-level search & filter support

## Project layout

```
todo-app/
├── backend/          Django REST API
│   ├── config/        settings, urls, wsgi/asgi
│   ├── accounts/      registration + JWT login/refresh/logout
│   ├── tasks/         Task model, serializer, views, urls
│   └── requirements.txt
└── frontend/          React app
    └── src/
        ├── api/        axios instance (token attach + refresh) & task API calls
        ├── context/     AuthContext (login/register/logout/session state)
        ├── components/ TaskItem, TaskEditModal, PrivateRoute
        └── pages/       LoginPage, RegisterPage, TasksPage
```

## 1. Backend setup (Django + MySQL)

### Create the MySQL database

```sql
CREATE DATABASE todo_db CHARACTER SET utf8mb4;
CREATE USER 'todo_user'@'localhost' IDENTIFIED BY 'your-password';
GRANT ALL PRIVILEGES ON todo_db.* TO 'todo_user'@'localhost';
FLUSH PRIVILEGES;
```

### Install & run

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

pip install -r requirements.txt

cp .env.example .env            # then edit .env with your DB credentials & secret key

python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser   # optional, for /admin/

python manage.py runserver
```

The API is now at `http://localhost:8000/api/`.

> **Note on `mysqlclient`:** it needs MySQL's development headers to build.
> - Ubuntu/Debian: `sudo apt install default-libmysqlclient-dev build-essential pkg-config`
> - macOS: `brew install mysql-client pkg-config`

### API endpoints

| Method | Endpoint                  | Description                          |
|--------|----------------------------|---------------------------------------|
| POST   | `/api/auth/register/`     | Create a new account                  |
| POST   | `/api/auth/login/`        | Get access + refresh tokens           |
| POST   | `/api/auth/refresh/`      | Exchange refresh token for new access |
| POST   | `/api/auth/logout/`       | Blacklist a refresh token             |
| GET    | `/api/auth/me/`           | Current authenticated user            |
| GET    | `/api/tasks/`             | List your tasks (filter/search/order) |
| POST   | `/api/tasks/`             | Create a task                         |
| GET    | `/api/tasks/<id>/`        | Retrieve a task                       |
| PATCH  | `/api/tasks/<id>/`        | Partially update a task               |
| PUT    | `/api/tasks/<id>/`        | Replace a task                        |
| DELETE | `/api/tasks/<id>/`        | Delete a task                         |

`GET /api/tasks/` supports `?completed=true|false`, `?priority=low|medium|high`,
`?search=text`, and `?ordering=due_date,-priority`.

All `/api/tasks/*` and `/api/auth/me/` endpoints require:
`Authorization: Bearer <access_token>`

## 2. Frontend setup (React)

```bash
cd frontend
npm install
cp .env.example .env    # points at http://localhost:8000/api by default
npm start
```

The app runs at `http://localhost:3000` and talks to the Django API.

## How auth works end-to-end

1. `POST /api/auth/register/` creates the user, then the frontend automatically
   calls `/api/auth/login/`.
2. Login returns `access` (30 min) and `refresh` (7 day) tokens, stored in
   `localStorage`, plus basic user info.
3. Every API request attaches `Authorization: Bearer <access>` via an axios
   request interceptor.
4. If a request gets a `401`, an axios response interceptor silently calls
   `/api/auth/refresh/`, stores the new access token, and retries the original
   request — so the user is never bounced out mid-session unless the refresh
   token itself has expired.
5. Logging out blacklists the refresh token server-side and clears local
   storage.

## Production notes

- Set `DEBUG=False`, a strong `DJANGO_SECRET_KEY`, and real `ALLOWED_HOSTS` in `.env`.
- Serve the Django app behind gunicorn/uwsgi + nginx, and build the React app
  with `npm run build` (serve the static bundle via nginx or any static host).
- Consider shortening the access token lifetime further and storing tokens in
  an httpOnly cookie instead of `localStorage` if you want stronger XSS
  protection — `localStorage` is used here for simplicity.
