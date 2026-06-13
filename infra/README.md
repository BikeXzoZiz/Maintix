# Maintix Infra

Local development uses Podman with `compose.yml`.

## Start Infrastructure Only

```sh
cp .env.example .env
podman compose up -d postgres redis minio minio-init
```

Services:

- PostgreSQL: `localhost:5432`
- Redis: `localhost:6379`
- MinIO API: `localhost:9000`
- MinIO Console: `localhost:9001`

## Start App Services After Scaffold

```sh
podman compose --profile app up -d
```

This starts:

- `api`
- `worker`
- `web`

## Start With Nginx Reverse Proxy

```sh
podman compose --profile app --profile proxy up -d
```

Nginx listens on:

- `http://localhost:8080`

Routes:

- `/` -> web
- `/api` -> api
- `/storage` -> minio

## Stop

```sh
podman compose down
```

To remove volumes:

```sh
podman compose down -v
```

