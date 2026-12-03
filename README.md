# Task Management Application

A full-stack task management app built with React, Node.js, Express and MySQL.

## Features
- Create, read, update and delete tasks
- Status, priority, due date and team-member assignment
- Search, filtering and sorting
- Dashboard counts including overdue tasks
- Server-side pagination
- REST API, request validation and centralized error handling

## Requirements
- Node.js 18+
- MySQL 8+
- npm

## 1. Create the database
Open MySQL Workbench or the MySQL command line and run `backend/database/schema.sql`.
This creates `task_management`, `users`, `tasks`, indexes, a foreign key and three sample users.

## 2. Configure the backend
```bash
cd backend
npm install
```

```bash
npm run dev
```
The API runs at http://localhost:5000. Check http://localhost:5000/api/health.

## 3. Start the frontend
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the Vite URL, normally http://localhost:5173.

## REST API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/health | API health |
| GET | /api/users | Team members |
| GET | /api/tasks | List tasks with filters and pagination |
| GET | /api/tasks/stats | Dashboard counts |
| GET | /api/tasks/:id | One task |
| POST | /api/tasks | Create task |
| PUT | /api/tasks/:id | Update task |
| DELETE | /api/tasks/:id | Delete task |

### Task list query parameters
`page`, `limit`, `search`, `status`, `priority`, `assigneeId`, `sortBy`, `order`.

Example:
`GET /api/tasks?page=1&limit=5&status=To%20Do&sortBy=due_date&order=ASC`



## Database relationship
One user can be assigned many tasks. `tasks.assignee_id` references `users.id`.
The foreign key prevents deleting a team member while tasks are assigned to them.


