# TaskFlow – JSDS Internship Task 2

## 1. Project Overview

TaskFlow is a full-stack task management application that allows users to register, log in, and manage their personal tasks. Task 2 focuses on improving backend validation, handling invalid inputs, and verifying the core API operations.

## 2. Technology Stack

- Frontend: Next.js, React, TypeScript, Tailwind CSS
- Backend: Node.js and Express.js
- Database: PostgreSQL
- Authentication: JWT and bcryptjs
- API: REST API
- Version Control: Git and GitHub

## 3. System Architecture

The application follows a client-server architecture.

1. The user interacts with the Next.js frontend.
2. The frontend sends HTTP requests to the Express backend.
3. JWT middleware verifies authenticated requests.
4. The backend validates incoming data.
5. PostgreSQL stores and retrieves user and task records.
6. The backend returns an appropriate JSON response.

## 4. Database Design

### Users

- id: Primary key
- name: User's name
- email: User's email address
- password: Hashed password

### Tasks

- id: Primary key
- user_id: Reference to the owning user
- title: Task title
- category: Task category
- priority: Task priority
- status: Task status
- due_date: Optional due date
- created_at: Creation timestamp

Each task is associated with a user through `user_id`.

## 5. API Design

### Authentication APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register | Register a user |
| POST | /api/auth/login | Authenticate a user |

### Task APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/tasks | Create a task |
| GET | /api/tasks | Retrieve user's tasks |
| PUT | /api/tasks/:id | Update a task |
| DELETE | /api/tasks/:id | Delete a task |

All task endpoints require JWT authentication.

## 6. Validation and Authorization

The task controller validates incoming data before database operations.

Validation includes:

- Task title must not be empty.
- Task title cannot exceed 150 characters.
- Category must be a non-empty string when provided.
- Priority must be Low, Medium, or High.
- Status must be Pending, In Progress, or Completed.
- Due date must use YYYY-MM-DD format and represent a valid date.
- Task ID must be a positive integer.
- Update requests must contain at least one field.

JWT middleware verifies the user's token. Task queries use the authenticated user's ID to restrict access to their own records.

## 7. Testing and Results

The following API tests were performed using PowerShell.

| Test Case | Expected Result | Result |
|---|---|---|
| Create a valid task | HTTP 201 | Passed |
| Invalid priority | HTTP 400 | Passed |
| Blank task title | HTTP 400 | Passed |
| Invalid status | HTTP 400 | Passed |
| Invalid due date | HTTP 400 | Passed |
| Invalid task ID | HTTP 400 | Passed |
| Retrieve tasks | HTTP 200 | Passed |
| Update an existing task | HTTP 200 | Passed |
| Delete an existing task | HTTP 200 | Passed |

All nine tested scenarios produced the expected results.

## 8. Error Handling

The API returns appropriate HTTP status codes for validation failures, missing tasks, unauthorized requests, and server errors.

Examples include:

- 400 – Invalid request data
- 401 – Unauthorized request
- 404 – Task not found
- 500 – Internal server error

## 9. Deployment Notes

The application can be run locally using Node.js, PostgreSQL, and the required environment variables.

Backend:
`node server.js`

Frontend:
`npm run dev`

Deployment can be performed using a suitable hosting provider and a managed PostgreSQL database. Actual cloud deployment was not performed as part of this implementation.

## 10. Conclusion

Task 2 improved the reliability of the TaskFlow backend by adding input validation and testing the main task management operations. The implementation demonstrates authentication, user-specific data access, REST API design, database integration, and error handling.