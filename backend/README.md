# Maintix Backend

Phase 1 API scaffold for Maintix.

Stack:

- NestJS REST API
- Prisma + PostgreSQL
- JWT access token + hashed refresh session
- RBAC permission guard
- Local disk attachment storage for development
- OpenAPI / Swagger at `/api/docs`

## Local Commands

```sh
npm install
npm run prisma:generate
npm run prisma:push
npm run prisma:seed
npm run start:dev
```

Seed login:

```text
username: superadmin
password: ChangeMe123!
```

With the repository compose file, the API runs at:

```text
http://localhost:3000/api/v1
```
