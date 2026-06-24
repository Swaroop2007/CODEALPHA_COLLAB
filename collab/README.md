# Collab – Project Management Tool

A full-stack collaborative project management app similar to Trello/Asana, with real-time WebSocket updates.

## Features

- **Auth** — JWT + refresh tokens, bcrypt password hashing
- **Projects** — Create, manage, invite members with role-based access
- **Kanban boards** — Drag-and-drop tasks across columns (To do / In progress / In review / Done)
- **Task cards** — Title, description, priority, assignee, due date, tags
- **Comments** — Threaded per-task comments with real-time typing indicators
- **Notifications** — Real-time push via WebSockets + persistent DB storage
- **Members** — Team directory and invite flow

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router v6, @hello-pangea/dnd, Socket.io-client |
| Backend | Node.js, Express, Socket.io |
| Database | PostgreSQL 16 |
| Auth | JWT (access + refresh tokens), bcryptjs |
| Real-time | WebSockets via Socket.io |

## Project Structure

```
collab/
├── backend/
│   ├── src/
│   │   ├── config/        # DB connection, migrations, seed
│   │   ├── controllers/   # auth, projects, tasks, comments, notifications, users
│   │   ├── middleware/    # JWT auth, error handler
│   │   ├── routes/        # Express route definitions
│   │   └── socket/        # Socket.io event handlers
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/    # Layout, modals, auth guard
│   │   ├── contexts/      # AuthContext, NotifContext
│   │   ├── pages/         # Dashboard, Board, Projects, Members, Auth
│   │   ├── services/      # Axios API client, Socket.io singleton
│   │   └── styles/        # Global CSS
│   └── package.json
└── docker-compose.yml
```

## Quick Start (Docker)

```bash
# 1. Clone and enter the project
git clone <your-repo>
cd collab

# 2. Start everything
docker-compose up --build

# 3. Run migrations and seed demo data
docker-compose exec backend npm run db:migrate
docker-compose exec backend npm run db:seed

# App is running at:
#   Frontend: http://localhost:3000
#   Backend:  http://localhost:5000
#   Demo login: alex@company.com / password123
```

## Manual Setup (without Docker)

### Prerequisites
- Node.js 18+
- PostgreSQL 16

### Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your DB credentials and JWT secrets

npm install
npm run db:migrate   # Create tables
npm run db:seed      # Load demo data
npm run dev          # Starts on :5000
```

### Frontend

```bash
cd frontend
cp .env.example .env
# Edit .env — set REACT_APP_API_URL and REACT_APP_WS_URL

npm install
npm start            # Starts on :3000
```

## API Reference

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/refresh` | Refresh access token |
| POST | `/api/auth/logout` | Invalidate refresh token |
| GET | `/api/auth/me` | Current user |

### Projects
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/projects` | My projects |
| POST | `/api/projects` | Create project |
| GET | `/api/projects/:id` | Project detail |
| PUT | `/api/projects/:id` | Update project |
| DELETE | `/api/projects/:id` | Delete project |
| POST | `/api/projects/:id/members` | Add member |
| DELETE | `/api/projects/:id/members/:uid` | Remove member |

### Tasks
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/projects/:pid/tasks` | List tasks (filter by status, assignee) |
| POST | `/api/projects/:pid/tasks` | Create task |
| GET | `/api/projects/:pid/tasks/:id` | Task detail + comments |
| PUT | `/api/projects/:pid/tasks/:id` | Update task |
| PATCH | `/api/projects/:pid/tasks/:id/move` | Move (drag-drop) |
| DELETE | `/api/projects/:pid/tasks/:id` | Delete task |

### Comments
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/projects/:pid/tasks/:tid/comments` | List comments |
| POST | `/api/projects/:pid/tasks/:tid/comments` | Add comment |
| PUT | `/api/comments/:id` | Edit comment |
| DELETE | `/api/comments/:id` | Delete comment |

### Notifications
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/notifications` | My notifications |
| PATCH | `/api/notifications/read-all` | Mark all read |
| PATCH | `/api/notifications/:id/read` | Mark one read |
| DELETE | `/api/notifications/:id` | Delete |

## WebSocket Events

### Client → Server
| Event | Payload | Description |
|---|---|---|
| `project:join` | `projectId` | Join a project room |
| `project:leave` | `projectId` | Leave a project room |
| `task:move` | `{ taskId, status, position, projectId }` | Broadcast drag-drop |
| `task:update` | `{ taskId, projectId, ...changes }` | Broadcast field edit |
| `comment:new` | `{ taskId, projectId, comment }` | Broadcast new comment |
| `typing:start` | `{ taskId, projectId }` | Show typing indicator |
| `typing:stop` | `{ taskId, projectId }` | Hide typing indicator |

### Server → Client
| Event | Payload | Description |
|---|---|---|
| `task:moved` | `{ taskId, status, movedBy }` | Someone moved a card |
| `task:updated` | task data | Someone edited a task |
| `comment:added` | comment + author | New comment posted |
| `user:typing` | `{ taskId, user }` | Someone is typing |
| `user:stopped-typing` | `{ taskId, userId }` | Stopped typing |
| `notification:new` | notification object | New notification |
| `notification:count` | `{ count }` | Unread count on connect |
| `user:online` | `{ userId, name, avatar }` | Member came online |

## Environment Variables

### Backend (.env)
```
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://user:pass@localhost:5432/collab_db
JWT_SECRET=32_char_random_string
JWT_REFRESH_SECRET=another_32_char_string
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3000
```

### Frontend (.env)
```
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_WS_URL=http://localhost:5000
```

## Production Checklist

- [ ] Set strong `JWT_SECRET` and `JWT_REFRESH_SECRET` (32+ random chars)
- [ ] Use `NODE_ENV=production`
- [ ] Enable SSL on PostgreSQL (`ssl: { rejectUnauthorized: true }`)
- [ ] Set `CLIENT_URL` to your actual frontend domain
- [ ] Build frontend: `npm run build` and serve via nginx or CDN
- [ ] Set up HTTPS (cert from Let's Encrypt or your cloud provider)
- [ ] Configure rate limiting (e.g. `express-rate-limit`) on auth routes
- [ ] Set up DB backups
- [ ] Use a process manager (PM2) or container orchestration (k8s) for the backend
