# Backend Architecture

เอกสารนี้เป็นแบบออกแบบ Backend Architecture สำหรับ Maintix โดยกำหนด stack หลักเป็น **NestJS + Prisma + PostgreSQL** เพื่อใช้เป็นแนวทางก่อนเริ่ม implement จริง

## 1. Recommended Stack

Backend stack:

```text
Runtime: Node.js LTS
Framework: NestJS
Language: TypeScript
ORM: Prisma
Database: PostgreSQL
Cache/Queue: Redis + BullMQ
API Style: REST
API Docs: OpenAPI / Swagger
Auth: JWT + Refresh Token
Validation: class-validator หรือ Zod
File Storage: Local / S3 / MinIO
Export: ExcelJS, docxtemplater, Playwright/Puppeteer
Testing: Jest + Supertest
Container: Docker
```

เหตุผลที่เลือก NestJS + Prisma:

- เหมาะกับระบบใหญ่ที่มีหลาย module
- โครงสร้างชัดเจนแบบ controller/service/module
- TypeScript ทั้ง frontend และ backend
- Prisma schema อ่านง่ายและ migration เป็นระบบ
- Type-safe query ช่วยลด bug
- ทำ REST API, RBAC, queue, cron, export job ได้ดี

## 2. Backend Principles

หลักการออกแบบ:

- API-first
- Modular monolith ใน phase แรก
- แยก module ตาม business domain
- ใช้ service layer คุม business logic
- Controller ไม่ควรมี logic หนัก
- Prisma อยู่หลัง repository/service เท่านั้น
- ทุก action สำคัญต้อง audit log
- ทุก API ต้อง validate input
- ทุก entity ที่มี project ต้อง enforce project scope
- Background jobs ใช้ queue ไม่ทำงานหนักใน request thread

## 3. High-Level Architecture

```text
Client Web / Mobile Web
        |
REST API / NestJS Controllers
        |
Guards / Interceptors / Pipes
        |
Application Services
        |
Domain Services
        |
Prisma Client
        |
PostgreSQL

Background Jobs
        |
BullMQ + Redis
        |
Export / Notification / SLA / PM Generate / Cleanup

File Storage
        |
Local / S3 / MinIO
```

## 4. Project Structure

โครงสร้าง backend ที่แนะนำ:

```text
src/
  main.ts
  app.module.ts

  config/
    app.config.ts
    database.config.ts
    storage.config.ts
    queue.config.ts

  common/
    decorators/
    filters/
    guards/
    interceptors/
    pipes/
    dto/
    types/
    utils/

  prisma/
    prisma.module.ts
    prisma.service.ts

  modules/
    auth/
    users/
    roles/
    projects/
    tickets/
    work-orders/
    pm/
    cm/
    breakdowns/
    defects/
    equipment/
    inventory/
    procurement/
    boq/
    utility/
    eia/
    daily-logs/
    sla/
    calendar/
    files/
    exports/
    reports/
    notifications/
    audit/
    settings/

  jobs/
    queues.module.ts
    processors/
    schedulers/

  integrations/
    email/
    line/
    sms/
    storage/
```

Prisma:

```text
prisma/
  schema.prisma
  migrations/
  seed.ts
```

## 5. Module Pattern

แต่ละ module ควรมี pattern ใกล้เคียงกัน:

```text
tickets/
  tickets.module.ts
  tickets.controller.ts
  tickets.service.ts
  tickets.repository.ts
  dto/
    create-ticket.dto.ts
    update-ticket.dto.ts
    ticket-query.dto.ts
  policies/
    ticket.policy.ts
  mappers/
    ticket.mapper.ts
```

Controller:

- รับ request
- validate DTO
- เรียก service
- return response

Service:

- business logic
- permission/project scope
- transaction
- audit log
- call other services

Repository:

- Prisma query
- query composition
- ไม่ใส่ business rule หนัก

Policy:

- ตรวจสิทธิ์เชิง domain เช่น ดู ticket นี้ได้หรือไม่

## 6. Core Backend Modules

### 6.1 Auth

หน้าที่:

- Login
- Refresh token
- Logout
- Password hashing
- Session/device tracking ถ้าต้องการ

Token strategy:

```text
access_token: 15-60 minutes
refresh_token: 7-30 days
```

Password:

- ใช้ bcrypt หรือ argon2
- ไม่เก็บ plain password

Endpoints:

```text
POST /auth/login
POST /auth/refresh
POST /auth/logout
GET /auth/me
```

### 6.2 Users / Roles / Permissions

หน้าที่:

- User CRUD
- Role assignment
- Permission seed
- Project membership

ใช้ RBAC:

```text
role -> permissions
user -> roles
user -> project scope
```

Guard:

```text
JwtAuthGuard
PermissionGuard
ProjectScopeGuard
```

### 6.3 Projects / Locations

จัดการ:

- Projects
- Buildings
- Floors
- Units
- Common areas

ทุก module ที่เกี่ยวกับโครงการต้องมี `project_id`

### 6.4 Tickets

หน้าที่:

- Create repair request
- List/filter/search tickets
- Ticket detail
- Assign technician
- Update status
- Attach image/video/document
- Convert to work order / defect claim ถ้าจำเป็น

ต้องเชื่อม:

- Requester policy
- SLA
- Notification
- Audit log
- File storage

### 6.5 Work Orders

ตารางกลางสำหรับ:

- Repair work order
- PM
- CM
- BM
- Inspection

หน้าที่:

- Assign
- Start
- Pause
- Resume
- Complete
- Close
- Parts used
- Checklist result
- SLA calculation

### 6.6 PM / CM / BM

PM:

- PM plan
- PM checklist
- Auto-generate work order

CM:

- Corrective work order
- Create from failed PM, utility anomaly, EIA, daily log

BM:

- Breakdown event
- Downtime
- Restore
- Root cause
- MTTR / MTBF

### 6.7 Defect & Warranty

หน้าที่:

- Defect claim
- Warranty claim
- Vendor acknowledgement
- Inspection
- Rework
- Warranty expiry alert

### 6.8 Equipment

หน้าที่:

- Equipment master
- Maintenance history
- Lifecycle score
- Replacement plan
- QR/barcode lookup

Background job:

- Recalculate lifecycle score

### 6.9 Inventory / Stock

หน้าที่:

- Item master
- Warehouse
- Stock balance
- Stock movement
- Receive / issue / return / transfer / adjustment

สำคัญ:

- Stock movement ต้องอยู่ใน transaction
- ห้ามแก้ stock balance ตรงโดยไม่สร้าง movement

### 6.10 Procurement

หน้าที่:

- PR
- RFQ
- Quotation
- PO
- GR
- Supplier
- Invoice metadata

เชื่อม:

- Stock receive จาก GR
- BOQ -> PR
- Work order waiting parts -> PR

### 6.11 BOQ

หน้าที่:

- BOQ header/items
- Approval
- Estimated vs actual
- Convert to PR

### 6.12 Utility

หน้าที่:

- Meter master
- Meter reading
- Usage calculation
- Abnormal usage alert
- Auto CM for anomaly

### 6.13 EIA

หน้าที่:

- EIA conditions
- Monitoring plan
- Reading result
- Non-compliance
- Corrective action / CM

### 6.14 Daily Logs

หน้าที่:

- Template
- Daily log submission
- Checklist
- Exception
- Auto CM

### 6.15 Files

หน้าที่:

- Upload
- Direct upload init/complete
- Download permission
- Attachment link
- Thumbnail metadata
- Cleanup

### 6.16 Reports / Exports

หน้าที่:

- Generate XLSX
- Generate PDF
- Generate DOCX
- Report schedule
- Operation reports
- Export jobs

ควรทำผ่าน queue

### 6.17 Notifications

หน้าที่:

- In-app notification
- Email
- LINE
- SMS/push ในอนาคต

Events:

- Ticket created
- Assigned
- SLA due soon
- SLA breached
- Breakdown critical
- Stock low
- PR/PO approval
- Daily log missing

### 6.18 Audit

หน้าที่:

- บันทึก action สำคัญ
- before/after JSON
- actor
- entity
- timestamp

## 7. API Design

ใช้ REST API ก่อน

MVP API contract อยู่ใน `MVP API Contract.md` และใช้ `/api/v1` เป็น base path

Pattern:

```text
GET    /resources
POST   /resources
GET    /resources/:id
PATCH  /resources/:id
DELETE /resources/:id
POST   /resources/:id/actions
```

ตัวอย่าง:

```text
GET /tickets
POST /tickets
GET /tickets/:id
PATCH /tickets/:id
POST /tickets/:id/assign
POST /tickets/:id/close
```

Pagination:

```text
page
limit
sort
order
```

Response:

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100
  }
}
```

Error format:

```json
{
  "error": {
    "code": "TICKET_NOT_FOUND",
    "message": "Ticket not found",
    "details": {}
  }
}
```

## 8. DTO / Validation

ใช้ DTO สำหรับทุก request

ตัวอย่าง:

```ts
export class CreateTicketDto {
  projectId: string;
  buildingId?: string;
  unitId?: string;
  categoryId: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  preferredAccessAt?: string;
}
```

Validation rules:

- UUID
- required fields
- enum
- max length
- file size/mime
- date range
- numeric range

## 9. Prisma Strategy

### 9.1 Prisma Schema

ใช้ `schema.prisma` เป็น source of truth ของ database model

โครง:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

### 9.2 Prisma Client

สร้าง `PrismaService` กลาง:

```ts
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  async onModuleInit() {
    await this.$connect();
  }
}
```

### 9.3 Transactions

ใช้ transaction สำหรับ:

- create ticket + attachment link + audit
- stock movement + stock balance update
- document number generation
- approve PO + audit
- goods receipt + stock receive

ตัวอย่าง:

```ts
await this.prisma.$transaction(async (tx) => {
  const docNo = await this.documentNumberService.next(tx, 'TICKET', projectId);
  const ticket = await tx.ticket.create({ data: { ticketNo: docNo } });
  await tx.auditLog.create({ data: { entityId: ticket.id } });
  return ticket;
});
```

### 9.4 Query Scope

ทุก query ที่เป็น project data ต้อง filter `projectId`

ห้าม:

```ts
findMany()
```

โดยไม่มี scope ใน service ที่ expose ให้ user

ควรมี helper:

```ts
buildProjectScope(user, projectId)
```

### 9.5 Soft Delete

Prisma ไม่มี soft delete built-in

แนวทาง:

- ใช้ `deletedAt`
- ทุก query list ต้อง filter `deletedAt: null`
- delete action ใช้ update `deletedAt`

## 10. Auth & RBAC

### 10.1 Guards

Guards:

```text
JwtAuthGuard
PermissionGuard
ProjectAccessGuard
```

Decorator:

```ts
@RequirePermissions('ticket.create')
@ProjectScoped()
```

### 10.2 Current User

ใช้ decorator:

```ts
@CurrentUser() user: AuthUser
```

AuthUser:

```ts
type AuthUser = {
  id: string;
  roles: string[];
  permissions: string[];
  projectIds: string[];
};
```

### 10.3 Permission Check

Permission check ต้องทำทั้ง:

- route-level
- domain-level

ตัวอย่าง:

- มี `ticket.view_own` ดู ticket ของตัวเอง
- มี `ticket.view_all` ดูทั้ง project

## 11. SLA Engine

SLA engine ควรเป็น service กลาง

หน้าที่:

- calculate due date
- business hours calendar
- holiday exclusion
- pause/resume effect
- 24/7 critical mode
- breach detection

Services:

```text
SlaPolicyService
SlaCalculatorService
SlaMonitorJob
```

SLA monitor job:

```text
ทุก 5-15 นาที
หา ticket/work_order ที่ใกล้ breach
ส่ง notification
mark breached ถ้าเกิน
```

## 12. Document Number Service

ออกเลขเอกสารต้องอยู่ใน transaction

Service:

```text
DocumentNumberService.next(tx, documentType, projectId)
```

ต้องใช้ row lock หรือ transaction isolation เพื่อกันเลขซ้ำ

Document types:

```text
TICKET
WO
PM
CM
BM
DF
WC
EQ
PR
RFQ
PO
GR
BOQ
DL
EIA
UTL
RPT_W
RPT_M
```

## 13. Background Jobs

ใช้ BullMQ + Redis

Queues:

```text
notifications
exports
sla
pm-generation
equipment-lifecycle
file-processing
cleanup
imports
```

Processors:

```text
NotificationProcessor
ExportProcessor
SlaMonitorProcessor
PmGenerationProcessor
LifecycleScoreProcessor
FileProcessingProcessor
CleanupProcessor
ImportProcessor
```

Cron jobs:

```text
PM auto generate: daily
SLA monitor: every 5-15 minutes
Lifecycle score: nightly
Stock low alert: daily
Daily log missing alert: daily/shift
Export cleanup: daily
File cleanup: daily
```

## 14. File Storage Integration

Storage service interface:

```ts
interface StorageService {
  upload(input: UploadInput): Promise<StoredFile>;
  getSignedUrl(path: string, expiresIn: number): Promise<string>;
  delete(path: string): Promise<void>;
}
```

Implementations:

```text
LocalStorageService
S3StorageService
MinioStorageService
```

Files module handles:

- metadata
- permission
- link entity
- signed URL
- cleanup

## 15. Export Architecture

Export ต้องทำ async

Flow:

```text
client -> POST /exports
API -> create export_job
API -> enqueue export job
worker -> generate file
worker -> upload file
worker -> update export_job completed
client -> download
```

Libraries:

```text
XLSX: ExcelJS
DOCX: docxtemplater
PDF: Playwright/Puppeteer
CSV: fast-csv
```

## 16. Import Architecture

Import flow:

```text
upload file
create import_job
parse file
validate rows
preview result
confirm import
insert/update data in transaction batches
generate error file if failed rows
```

ควรทำผ่าน queue เมื่อไฟล์ใหญ่

## 17. Event Design

ใช้ internal domain events เพื่อลด coupling

ตัวอย่าง events:

```text
ticket.created
ticket.assigned
work_order.completed
work_order.paused
breakdown.created
stock.low
po.approved
daily_log.exception_found
eia.non_compliance_found
export.completed
```

Event handlers:

- notification
- audit
- create CM
- update lifecycle
- report metrics

## 18. Error Handling

ใช้ global exception filter

Error categories:

```text
VALIDATION_ERROR
AUTH_REQUIRED
PERMISSION_DENIED
NOT_FOUND
CONFLICT
BUSINESS_RULE_FAILED
INTERNAL_ERROR
```

Business exception:

```ts
throw new BusinessException('STOCK_NOT_ENOUGH', 'Stock quantity is not enough');
```

## 19. Logging

ใช้ structured logging

ควร log:

- request id
- user id
- project id
- route
- status code
- response time
- error stack เฉพาะ server log

ไม่ควร log:

- password
- token
- sensitive file signed URL

## 20. Testing Strategy

MVP acceptance criteria, UAT checklist และ test scope ราย module อยู่ใน `MVP Acceptance Criteria and UAT Checklist.md`

### 20.1 Unit Tests

ทดสอบ:

- SLA calculation
- permission policy
- document number
- stock movement
- lifecycle score
- import validation

### 20.2 Integration Tests

ทดสอบ:

- API + database
- transaction
- auth guard
- permission
- file metadata

### 20.3 E2E Tests

ทดสอบ flow:

- create ticket
- assign work order
- pause/resume
- close work order
- create PM
- create stock issue
- approve PR/PO

## 21. API Documentation

ใช้ Swagger/OpenAPI

URL:

```text
/api/docs
```

ต้องมี:

- auth bearer
- DTO schema
- response examples
- error examples
- upload endpoint docs

## 22. Environment Variables

ตัวอย่าง:

```env
NODE_ENV=development
APP_PORT=3000
APP_TIMEZONE=Asia/Bangkok

DATABASE_URL=postgresql://user:pass@localhost:5432/maintix

JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
JWT_ACCESS_EXPIRES_IN=1h
JWT_REFRESH_EXPIRES_IN=30d

REDIS_HOST=localhost
REDIS_PORT=6379

STORAGE_DRIVER=local
STORAGE_LOCAL_ROOT=/app/storage

S3_BUCKET=
S3_REGION=
S3_ENDPOINT=
S3_ACCESS_KEY=
S3_SECRET_KEY=

MAIL_HOST=
MAIL_PORT=
MAIL_USER=
MAIL_PASSWORD=

LINE_CHANNEL_TOKEN=
```

## 23. Deployment

Services:

```text
api
worker
scheduler
postgres
redis
storage
nginx
```

Docker compose local:

```text
api
postgres
redis
minio optional
```

Production:

- API replicas
- worker replicas
- managed PostgreSQL หรือ dedicated PostgreSQL
- Redis
- object storage
- Nginx/reverse proxy

## 24. Security

ข้อกำหนด:

- Helmet
- CORS allowlist
- Rate limit login
- Password hashing
- JWT rotation
- Refresh token revoke
- Permission guard
- Project scope guard
- File download permission
- Audit sensitive actions
- Validate upload MIME/content
- SQL injection ป้องกันโดย Prisma
- Avoid exposing stack trace in production

## 25. Performance

แนวทาง:

- pagination ทุก list
- select เฉพาะ field ที่ใช้
- avoid N+1 query
- index ตาม Database Design
- cache master data ที่เปลี่ยนไม่บ่อย
- background job สำหรับงานหนัก
- export async
- dashboard อาจใช้ materialized view ใน phase หลัง

## 26. Prisma Migration Workflow

Commands:

```text
npx prisma migrate dev
npx prisma migrate deploy
npx prisma generate
npx prisma db seed
```

Workflow:

```text
แก้ schema.prisma
สร้าง migration
review SQL
run migration local
run test
deploy migration
generate client
```

ข้อควรระวัง:

- migration production ต้อง review SQL
- ห้าม reset database production
- seed production ต้องแยกจาก dev seed

## 27. Suggested MVP Backend Scope

Phase 1 backend:

- Auth
- Users / roles basic
- Projects / buildings / units
- Requester policy
- Ticket CRUD
- Image/video attachment metadata
- Basic file upload local
- Assignment
- Status update
- Basic SLA policy
- Work calendar basic
- Dashboard summary basic
- Audit log basic

ยังไม่ทำใน MVP:

- form builder
- advanced export
- advanced procurement
- lifecycle scoring
- materialized views
- external ERP integration

## 28. Open Questions

1. [ตัดสินใจแล้ว] จะใช้ class-validator หรือ Zod เป็น validation หลัก: ใช้ `class-validator` + `class-transformer`
2. [ตัดสินใจแล้ว] ต้องการ refresh token แบบเก็บ hash ใน DB หรือ stateless: เก็บ refresh token hash ใน DB
3. [ตัดสินใจแล้ว] ต้องใช้ Prisma middleware สำหรับ soft delete หรือ enforce ใน repository: enforce ใน repository/service layer
4. [ตัดสินใจแล้ว] ต้องใช้ row-level security ใน PostgreSQL ตั้งแต่แรกหรือไม่: ยังไม่ใช้ RLS ใน MVP และ enforce project scope ที่ application layer
5. [ตัดสินใจแล้ว] จะใช้ MinIO ใน local/prod on-premise หรือ S3 จริง: ใช้ storage abstraction แบบ S3-compatible; on-premise ใช้ MinIO เป็น default, cloud ใช้ S3-compatible provider ได้
6. [ตัดสินใจแล้ว] Queue worker จะแยก process ตั้งแต่แรกหรือรวมใน API ก่อน: แยก worker process ตั้งแต่ scaffold แรก
7. [ตัดสินใจแล้ว] Export PDF จะใช้ Playwright หรือ Puppeteer: ใช้ Playwright
8. [ตัดสินใจแล้ว] ต้องรองรับ multi-organization ตั้งแต่ schema แรกหรือไม่: เพิ่ม `organizations` ตั้งแต่ schema แรก แต่ MVP ใช้ single default organization
9. [ตัดสินใจแล้ว] จะใช้ REST อย่างเดียวหรือเตรียม GraphQL ในอนาคต: ใช้ REST อย่างเดียวใน MVP
10. [ตัดสินใจแล้ว] ต้องมี API versioning `/api/v1` ตั้งแต่แรกหรือไม่: ใช้ `/api/v1` ตั้งแต่แรก

รายละเอียด decision อยู่ใน `Decision Log.md` หัวข้อ `2026-06-13: Backend, Database และ File Storage Decisions`
