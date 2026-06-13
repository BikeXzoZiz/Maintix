# Maintix

Maintix is a maintenance management web application for building operations.

## Project Layout

```text
Maintix/
  backend/      # NestJS API + Prisma, scaffold here
  frontend/     # Vite React web app, scaffold here
  docs/         # Requirement, architecture, MVP contract, wireframe, UAT docs
```

## Development Runtime

Local development uses Podman:

```sh
cp .env.example .env
podman compose up -d postgres redis minio minio-init
```

Use `podman compose` or `podman-compose` with `compose.yml` after scaffold files are added.

After backend/frontend scaffold is ready:

```sh
podman compose --profile app up -d
```

With Nginx reverse proxy:

```sh
podman compose --profile app --profile proxy up -d
```

Local URLs:

- Web direct: `http://localhost:5173`
- API direct: `http://localhost:3000/api/v1`
- Nginx proxy: `http://localhost:8080`
- MinIO Console: `http://localhost:9001`

## MVP Documents

Start from:

- `docs/Design Gap Checklist.md`
- `docs/MVP Scope.md`
- `docs/MVP API Contract.md`
- `docs/MVP Wireframes and Form Detail.md`
- `docs/MVP Acceptance Criteria and UAT Checklist.md`
