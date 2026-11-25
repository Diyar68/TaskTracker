# TaskTracker-API

A simple REST API for managing tasks built with **Spring Boot**.
This project was created to learn the fundamentals of backend development with Java, Spring Boot, REST APIs, validation, testing, and database integration.

---

## Features

* Create new tasks
* View all tasks
* Update existing tasks
* Delete tasks
* Mark tasks as **IN_PROGRESS**
* Mark tasks as **DONE**
* Request validation
* Global exception handling
* Unit tests with JUnit & Mockito
* Controller tests with MockMvc
* Local SQLite database with persistence across restarts
* Global CORS configuration

---

## Tech Stack

* Java 21
* Spring Boot
* Spring Web
* Spring Data JPA
* SQLite via Xerial SQLite JDBC and Hibernate's SQLite dialect
* Maven
* JUnit 5
* Mockito
* MockMvc

---

## Project Structure

```text
src
├── controller
├── dto
├── entity
├── exception
├── mapper
├── repository
├── service
└── config
```

---

## API Endpoints

| Method | Endpoint                  | Description              |
| ------ | ------------------------- | ------------------------ |
| GET    | `/tasks`                  | Get all tasks            |
| POST   | `/tasks`                  | Create a new task        |
| PUT    | `/tasks/{id}`             | Update a task            |
| DELETE | `/tasks/{id}`             | Delete a task            |
| PATCH  | `/tasks/{id}/status`      | Update status using `{"status":"DONE"}` |

---

## Example Request

### Create Task

**POST** `/tasks`

```json
{
  "description": "Learn Spring Boot"
}
```

### Example Response

```json
{
  "id": 1,
  "description": "Learn Spring Boot",
  "status": "TODO"
}
```

---

## Validation

Requests are validated before they reach the service layer.

Example:

```json
{
  "description": ""
}
```

returns **400 Bad Request**.

---

## Error Handling

The application uses a global exception handler.

Example:

```json
{
  "status": 404,
  "error": "Not Found",
  "message": "Task with id 5 does not exist",
  "path": "/tasks/5",
  "timestamp": "2026-07-07T12:30:15"
}
```

---

## Running the Project

### 1. Clone the repository

```bash
git clone https://github.com/Diyar68/TaskTracker.git
```

### 2. Start the application with Java 21

```bash
cd backend
./mvnw spring-boot:run
```

or

```bash
mvn spring-boot:run
```

The API will be available at:

```text
http://localhost:8080
```

### Local database

The default database is `data/tasks.db` relative to the application's working
directory. With the command above it is `backend/data/tasks.db`. Spring creates
the parent directory, the JDBC driver opens or creates the file, and Hibernate
creates the tables on first startup. Use the same working directory for subsequent
starts, or set `TASKTRACKER_DATABASE_PATH` to an absolute file path.

SQLite runs inside the application process. It needs a writable local directory,
including for SQLite's temporary journal files. The application uses a single
pooled connection because SQLite permits only one writer at a time. For backups,
stop the application before copying the database file. Hibernate's `update` mode
creates the initial schema, but SQLite has limited support for altering existing
tables. Back up the file and plan schema migrations before changing entities.

Existing PostgreSQL data stays in PostgreSQL. The new SQLite database starts
empty unless you explicitly import data.

---

## Running Tests

Run all tests with:

```bash
./mvnw test
```

The integration test uses a temporary SQLite file and checks the REST API before
and after restarting Spring Boot. The local application database is unaffected.

---

## Future Improvements

* React frontend
* Authentication with JWT
* User accounts
* Search and filtering
* Pagination
* Docker support
* Deployment
* CI/CD with GitHub Actions

---

## Learning Goals

This project was built to practice:

* REST API development
* Spring Boot architecture
* Layered architecture
* DTOs and mapping
* Validation
* Exception handling
* Testing with JUnit and Mockito
* Database integration with SQLite
* Clean and maintainable backend development
