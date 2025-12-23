## Blog API (Node.js, Express, MySQL, JWT)

This is a RESTful Blog Application API built with **Node.js**, **Express**, **Sequelize (MySQL)**, and **JWT authentication**.

It supports:
- **Users**: register and log in to receive a JWT (with `role` support: `user` or `admin`).
- **Posts**: create, read (all / single), update, and delete.
- **Comments**: create, read (all / by post / single), update, and delete.

### 1. Setup

1. Install dependencies (already in `package.json`):

```bash
npm install
```

2. Create a MySQL database (example):

```sql
CREATE DATABASE blog_db;
```

3. Create a `.env` file in the project root with:

```bash
PORT=3000
DB_HOST=localhost
DB_NAME=blog_db
DB_USER=your_mysql_user
DB_PASSWORD=your_mysql_password
JWT_SECRET=your_jwt_secret
```

4. (Optional) Run SQL schema manually instead of letting Sequelize create tables:

You can run `db/schema.sql` in your MySQL database if your assignment requires explicit SQL scripts.

5. Run the server:

```bash
npm run dev
# or
npm start
```

The API will be available at `http://localhost:3000`.

### 2. Main Endpoints

Base path: `/api`

- **Auth**
  - `POST /api/auth/register` – body: `{ "username", "email", "password", "role"? }` (`role` defaults to `"user"`, but you can set `"admin"` explicitly)
  - `POST /api/auth/login` – body: `{ "email", "password" }` → returns `{ "token" }`

- **Posts** (JWT required for write operations)
  - `POST /api/posts` – create post (requires `Authorization: Bearer <token>`)
  - `GET /api/posts` – list posts with author and comments, supports **dynamic controls**:
    - `?page=<number>` and `?limit=<number>` for pagination
    - `?author_id=<userId>` to filter by author
    - `?q=<searchTerm>` to search in post titles
  - `GET /api/posts/:id` – get single post
  - `PUT /api/posts/:id` – update own post
  - `DELETE /api/posts/:id` – delete own post; **admin** can delete any post

- **Comments** (JWT required for write operations)
  - `POST /api/comments` – body: `{ "postId", "content" }`
  - `GET /api/comments` – list comments; supports **dynamic controls**:
    - `?page=<number>` and `?limit=<number>` for pagination
    - `?post_id=<postId>` to filter by post
  - `GET /api/comments/:id` – get single comment
  - `PUT /api/comments/:id` – update own comment
  - `DELETE /api/comments/:id` – delete own comment; **admin** can delete any comment

### 3. Testing

Jest and Supertest are configured with example integration tests under `tests/app.test.js`.
Run the test suite with:

```bash
npm test
```

### 4. API Documentation (Swagger)

- Swagger UI is available at: `http://localhost:3000/api/docs`
- It documents the main routes in `src/routes/`.

### 5. Notes

- All write operations (creating/updating/deleting posts or comments) require a valid JWT in the `Authorization` header.
- The database tables (`users`, `posts`, `comments`) are created automatically via Sequelize `sync()` on server start.


