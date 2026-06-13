# Maintix MVP API Contract

เอกสารนี้เป็น contract กลางของ REST API สำหรับ Phase 1 MVP โดยอ้างอิง `MVP Scope.md`, `Backend Architecture.md` และ `implement.md`

## 1. Contract Rules

Base URL:

```text
/api/v1
```

Auth:

- ใช้ Bearer access token
- Refresh token เก็บ hash ใน DB
- Endpoint ทั้งหมดต้อง authenticate ยกเว้น `POST /auth/login` และ `POST /auth/refresh`

Content types:

- JSON: `application/json`
- Upload: `multipart/form-data`

Date/time:

- ส่งและรับเป็น ISO 8601 UTC เช่น `2026-06-13T08:30:00.000Z`
- UI แปลง timezone ตาม project/user

ID:

- Business resource ใช้ UUID
- API path ใช้ `:id` เป็น UUID ยกเว้นระบุเป็นอย่างอื่น

## 2. Standard Response

Single resource:

```json
{
  "data": {
    "id": "uuid"
  }
}
```

List resource:

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "totalPages": 5
  }
}
```

Action response:

```json
{
  "data": {
    "success": true
  }
}
```

## 3. Standard Error

Error format:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": {
      "fields": [
        {
          "field": "priority",
          "message": "priority must be one of: critical, high, medium, low"
        }
      ]
    },
    "requestId": "req_01HZX..."
  }
}
```

HTTP status mapping:

| HTTP | Code | Meaning |
| --- | --- | --- |
| 400 | `BAD_REQUEST` | Request format หรือ business input ไม่ถูกต้อง |
| 401 | `UNAUTHORIZED` | ไม่มี token หรือ token หมดอายุ |
| 403 | `FORBIDDEN` | ไม่มี permission หรืออยู่นอก project scope |
| 404 | `RESOURCE_NOT_FOUND` | ไม่พบ resource หรือไม่ควรเปิดเผยว่ามี resource |
| 409 | `CONFLICT` | ข้อมูลชนกัน เช่น duplicate email/document no. |
| 413 | `FILE_TOO_LARGE` | ไฟล์เกินขนาดที่กำหนด |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | MIME type ไม่รองรับ |
| 422 | `VALIDATION_ERROR` | Field validation ไม่ผ่าน |
| 429 | `RATE_LIMITED` | เรียกถี่เกิน policy |
| 500 | `INTERNAL_SERVER_ERROR` | Error ภายในระบบ |

Validation message pattern:

- Required: `{field} is required`
- Enum: `{field} must be one of: {values}`
- UUID: `{field} must be a valid UUID`
- Max length: `{field} must be at most {max} characters`
- Date range: `{field} must be after {otherField}`
- File type: `{field} file type is not allowed`
- File size: `{field} must not exceed {maxSize}`

## 4. Pagination, Filter, Search และ Sort

Pagination query:

```text
page=1
limit=20
```

Rules:

- `page` default `1`
- `limit` default `20`
- `limit` max `100`

Search:

```text
search=water leak
```

Sort:

```text
sort=createdAt
order=desc
```

Rules:

- `order` ใช้ `asc|desc`
- ถ้าไม่ส่ง ใช้ `createdAt desc`
- แต่ละ endpoint ต้อง whitelist field ที่ sort ได้

Common filters:

```text
projectId=uuid
status=new,in_progress
priority=critical,high
assignedToId=uuid
createdFrom=2026-06-01
createdTo=2026-06-30
slaStatus=on_track,due_soon,breached
```

## 5. Shared Schemas

### 5.1 User Summary

```json
{
  "id": "uuid",
  "fullName": "Somchai Maintix",
  "email": "somchai@example.com",
  "phone": "0812345678",
  "role": {
    "id": "uuid",
    "key": "technician",
    "name": "Technician"
  },
  "isActive": true
}
```

### 5.2 Project Summary

```json
{
  "id": "uuid",
  "code": "PRJ001",
  "name": "Maintix Tower",
  "isActive": true
}
```

### 5.3 Attachment

```json
{
  "id": "uuid",
  "fileName": "before-photo.jpg",
  "mimeType": "image/jpeg",
  "fileSize": 1048576,
  "attachmentType": "image",
  "uploadedBy": {},
  "uploadedAt": "2026-06-13T08:30:00.000Z"
}
```

### 5.4 Ticket Summary

```json
{
  "id": "uuid",
  "ticketNo": "TICKET-PRJ001-2026-000001",
  "project": {},
  "locationText": "Tower A / Floor 12 / Room 1201",
  "category": "plumbing",
  "priority": "high",
  "status": "assigned",
  "slaStatus": "on_track",
  "slaDueAt": "2026-06-13T12:00:00.000Z",
  "assignedTo": {},
  "requesterName": "Niti Admin",
  "createdAt": "2026-06-13T08:00:00.000Z"
}
```

## 6. Permissions

Canonical enum values ที่ API ใช้:

```text
ticket.status=new|acknowledged|assigned|in_progress|waiting|completed|closed|cancelled|overdue
ticket.priority=critical|high|medium|low
sla.status=on_track|due_soon|breached
calendar.mode=business_hours|24_7
attachment.type=image|video|document
```

MVP permissions:

```text
auth.login
dashboard.view
project.view
user.view
user.create
user.update
user.deactivate
user.reset_password
role.view
role.manage
ticket.create
ticket.view_all
ticket.view_assigned
ticket.view_own
ticket.update
ticket.assign
ticket.update_status
ticket.close
ticket.cancel
ticket.comment
ticket.attachment.upload
ticket.attachment.download
ticket.attachment.delete
ticket.requester_policy.manage
sla.view
sla.manage
calendar.view
calendar.manage
audit.view
```

Role defaults:

| Role | Key permissions |
| --- | --- |
| Super Admin | ทุก permission ทุก project |
| Project Admin | จัดการ users/project settings/tickets ใน project |
| Manager | dashboard, ticket view/close, SLA/calendar view/manage ตาม project policy |
| Supervisor | ticket view/assign/update/close ใน project |
| Technician | ticket view_assigned/update_status/comment/upload attachment |
| Juristic / Building Admin | ticket create/view/update/comment/upload |
| Employee | ticket create/view_own/comment/upload |

## 7. Project Scope Rules

Default:

- Resource ที่มี `projectId` ต้องอยู่ใน project ที่ user เป็นสมาชิก
- Super Admin ดูได้ทุก project
- Project Admin/Manager/Supervisor ดูได้เฉพาะ project ที่ได้รับสิทธิ์
- Technician ดู ticket ที่ assign ให้ตัวเอง และ ticket ใน project ตาม permission
- Juristic/Building Admin ดู ticket ใน project ตาม permission
- Employee ดู ticket ที่ตัวเองสร้างเป็นหลัก

API behavior:

- ถ้า resource อยู่นอก project scope ให้ตอบ `404 RESOURCE_NOT_FOUND` หรือ `403 FORBIDDEN` ตาม endpoint policy
- List endpoint ต้อง filter ตาม project scope เสมอ
- `projectId` ที่ส่งใน request ต้อง validate กับ membership ก่อนสร้าง resource

## 8. Endpoint Contract

### 8.1 Auth และ Me

| Method | Path | Purpose | Request | Response | Permission | Scope |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/auth/login` | Login | `LoginRequest` | `AuthTokenResponse` | public | none |
| POST | `/auth/refresh` | Refresh access token | `RefreshTokenRequest` | `AuthTokenResponse` | public | session |
| POST | `/auth/logout` | Revoke current refresh token | none | `ActionResponse` | authenticated | session |
| GET | `/me` | Current user profile | none | `MeResponse` | authenticated | own |

Request DTO:

```json
{
  "emailOrUsername": "admin@example.com",
  "password": "secret"
}
```

Auth token response:

```json
{
  "data": {
    "accessToken": "jwt",
    "refreshToken": "opaque-token",
    "expiresIn": 900,
    "user": {},
    "projects": []
  }
}
```

### 8.2 Projects

| Method | Path | Purpose | Request | Response | Permission | Scope |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/projects` | Project switcher/list | query | `ProjectSummary[]` | `project.view` | membership |
| GET | `/projects/:id` | Project detail basic | none | `ProjectDetail` | `project.view` | project |

Filters:

```text
search
isActive
```

### 8.3 Users

| Method | Path | Purpose | Request | Response | Permission | Scope |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/users` | User list | query | `UserSummary[]` | `user.view` | project filter |
| POST | `/users` | Create user | `CreateUserRequest` | `UserDetail` | `user.create` | project membership |
| GET | `/users/:id` | User detail | none | `UserDetail` | `user.view` | shared project |
| PATCH | `/users/:id` | Update user | `UpdateUserRequest` | `UserDetail` | `user.update` | shared project |
| POST | `/users/:id/deactivate` | Deactivate user | `DeactivateUserRequest` | `ActionResponse` | `user.deactivate` | shared project |
| POST | `/users/:id/reset-password` | Reset password | `ResetPasswordRequest` | `ActionResponse` | `user.reset_password` | shared project |
| PUT | `/users/:id/projects` | Replace project memberships | `UpdateUserProjectsRequest` | `UserDetail` | `user.update` | manageable projects |

Create user request:

```json
{
  "fullName": "Somchai Maintix",
  "email": "somchai@example.com",
  "username": "somchai",
  "phone": "0812345678",
  "password": "initialPassword",
  "roleId": "uuid",
  "projectIds": ["uuid"],
  "isActive": true
}
```

Validation:

- `email` unique ถ้ามี
- `username` unique ถ้ามี
- ต้องมี `email` หรือ `username` อย่างน้อยหนึ่งค่า
- `projectIds` ต้องอยู่ใน project ที่ผู้ทำรายการ manage ได้

### 8.4 Roles

| Method | Path | Purpose | Request | Response | Permission | Scope |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/roles` | Role list | query | `Role[]` | `role.view` | organization |
| POST | `/roles` | Create role basic | `CreateRoleRequest` | `RoleDetail` | `role.manage` | organization |
| GET | `/roles/:id` | Role detail | none | `RoleDetail` | `role.view` | organization |
| PATCH | `/roles/:id` | Update role permissions | `UpdateRoleRequest` | `RoleDetail` | `role.manage` | organization |
| GET | `/permissions` | Permission catalog | none | `Permission[]` | `role.view` | none |

Create/update role request:

```json
{
  "name": "Supervisor",
  "key": "supervisor",
  "description": "Assign and manage tickets",
  "permissionKeys": ["ticket.view_all", "ticket.assign"]
}
```

### 8.5 Requester Policies

| Method | Path | Purpose | Request | Response | Permission | Scope |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/projects/:projectId/requester-policies` | Get requester policy | none | `RequesterPolicy[]` | `ticket.requester_policy.manage` | project |
| PUT | `/projects/:projectId/requester-policies` | Replace requester policy | `UpdateRequesterPoliciesRequest` | `RequesterPolicy[]` | `ticket.requester_policy.manage` | project |

Request:

```json
{
  "policies": [
    {
      "roleKey": "juristic",
      "canCreateTicket": true
    },
    {
      "roleKey": "tenant",
      "canCreateTicket": false
    }
  ]
}
```

### 8.6 Dashboard

| Method | Path | Purpose | Request | Response | Permission | Scope |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/dashboard/summary` | KPI summary | query | `DashboardSummary` | `dashboard.view` | project filter |
| GET | `/dashboard/tickets-by-status` | Ticket status counts | query | `StatusCount[]` | `dashboard.view` | project filter |
| GET | `/dashboard/my-work` | Current user's work | query | `TicketSummary[]` | `dashboard.view` | own/project |
| GET | `/dashboard/recent-activity` | Recent activity | query | `ActivityItem[]` | `dashboard.view` | project filter |

Filters:

```text
projectId
dateFrom
dateTo
```

Dashboard summary response:

```json
{
  "data": {
    "newTickets": 12,
    "inProgressTickets": 8,
    "dueSoonTickets": 3,
    "breachedTickets": 1,
    "unassignedTickets": 4,
    "myOpenTickets": 5
  }
}
```

### 8.7 Tickets

| Method | Path | Purpose | Request | Response | Permission | Scope |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/tickets` | Ticket list | query | `TicketSummary[]` | `ticket.view_all/view_assigned/view_own` | project/own |
| POST | `/tickets` | Create ticket | `CreateTicketRequest` | `TicketDetail` | `ticket.create` | project/requester policy |
| GET | `/tickets/:id` | Ticket detail | none | `TicketDetail` | `ticket.view_*` | project/own/assigned |
| PATCH | `/tickets/:id` | Edit ticket main fields | `UpdateTicketRequest` | `TicketDetail` | `ticket.update` | project |
| POST | `/tickets/:id/assign` | Assign/reassign technician | `AssignTicketRequest` | `TicketDetail` | `ticket.assign` | project |
| POST | `/tickets/:id/status` | Update status | `UpdateTicketStatusRequest` | `TicketDetail` | `ticket.update_status` | project/assigned |
| POST | `/tickets/:id/close` | Close ticket | `CloseTicketRequest` | `TicketDetail` | `ticket.close` | project |
| POST | `/tickets/:id/cancel` | Cancel ticket | `CancelTicketRequest` | `TicketDetail` | `ticket.cancel` | project |
| GET | `/tickets/:id/timeline` | Ticket timeline | none | `TimelineItem[]` | `ticket.view_*` | project/own/assigned |
| POST | `/tickets/:id/comments` | Add comment | `CreateCommentRequest` | `Comment` | `ticket.comment` | project/own/assigned |

List filters:

```text
projectId
status
priority
category
assignedToId
requesterId
slaStatus
createdFrom
createdTo
search
sort
order
page
limit
```

Create ticket request:

```json
{
  "projectId": "uuid",
  "buildingId": "uuid",
  "floor": "12",
  "unitText": "1201",
  "areaText": "Kitchen",
  "requesterName": "Niti Admin",
  "requesterPhone": "0812345678",
  "requesterEmail": "requester@example.com",
  "category": "plumbing",
  "priority": "high",
  "description": "Water leak under sink",
  "preferredAccessStartAt": "2026-06-14T02:00:00.000Z",
  "preferredAccessEndAt": "2026-06-14T05:00:00.000Z"
}
```

Required fields:

- `projectId`
- `requesterName`
- `category`
- `priority`
- `description`
- อย่างน้อยหนึ่ง location field: `buildingId`, `unitText` หรือ `areaText`

Update ticket request:

```json
{
  "locationText": "Tower A / Floor 12 / Room 1201",
  "category": "plumbing",
  "priority": "medium",
  "description": "Updated description",
  "preferredAccessStartAt": "2026-06-14T02:00:00.000Z",
  "preferredAccessEndAt": "2026-06-14T05:00:00.000Z"
}
```

Assign request:

```json
{
  "assignedToId": "uuid",
  "note": "Assign to plumbing technician"
}
```

Status update request:

```json
{
  "status": "in_progress",
  "note": "Technician started work"
}
```

Close request:

```json
{
  "resolutionNote": "Leak fixed and tested",
  "closedAt": "2026-06-13T10:30:00.000Z"
}
```

Ticket detail response:

```json
{
  "data": {
    "id": "uuid",
    "ticketNo": "TICKET-PRJ001-2026-000001",
    "project": {},
    "locationText": "Tower A / Floor 12 / Room 1201",
    "requesterName": "Niti Admin",
    "requesterPhone": "0812345678",
    "category": "plumbing",
    "priority": "high",
    "description": "Water leak under sink",
    "status": "assigned",
    "slaStatus": "on_track",
    "slaDueAt": "2026-06-13T12:00:00.000Z",
    "assignedTo": {},
    "createdBy": {},
    "createdAt": "2026-06-13T08:00:00.000Z",
    "updatedAt": "2026-06-13T08:20:00.000Z",
    "attachments": [],
    "latestTimeline": []
  }
}
```

Business rules:

- Create ticket ต้องผ่าน requester policy ของ project
- `closed` และ `cancelled` แก้ไขข้อมูลหลักไม่ได้
- Technician อัปเดต status ได้เฉพาะ ticket ที่ assign ให้ตนเอง เว้นแต่มี `ticket.update_status` แบบ project-wide
- `completed` ต้องมี note หรือ attachment อย่างน้อยหนึ่งอย่างถ้า project policy กำหนด

### 8.8 Ticket Attachments

| Method | Path | Purpose | Request | Response | Permission | Scope |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/tickets/:id/attachments` | List ticket attachments | none | `Attachment[]` | `ticket.attachment.download` | ticket scope |
| POST | `/tickets/:id/attachments` | Upload attachment | multipart | `Attachment` | `ticket.attachment.upload` | ticket scope |
| GET | `/attachments/:id/download` | Get signed/download URL | none | `DownloadUrlResponse` | `ticket.attachment.download` | attachment scope |
| DELETE | `/attachments/:id` | Delete attachment | none | `ActionResponse` | `ticket.attachment.delete` | attachment scope |

Upload fields:

```text
file
attachmentType=image|video|document
description optional
```

Download response:

```json
{
  "data": {
    "url": "https://signed-url",
    "expiresIn": 600
  }
}
```

Rules:

- Image/video/document MIME type ต้องอยู่ใน allowlist
- Video จำกัดด้วย file size ตาม storage policy
- Download sensitive attachment ต้อง audit
- Attachment ที่ถูกลบเป็น soft delete

### 8.9 SLA Policies Basic

| Method | Path | Purpose | Request | Response | Permission | Scope |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/projects/:projectId/sla-policies` | Get SLA rules | none | `SlaPolicy[]` | `sla.view` | project |
| PUT | `/projects/:projectId/sla-policies` | Replace SLA rules | `UpdateSlaPoliciesRequest` | `SlaPolicy[]` | `sla.manage` | project |
| POST | `/projects/:projectId/sla-policies/preview` | Preview due date | `PreviewSlaRequest` | `PreviewSlaResponse` | `sla.manage` | project |

SLA policy request:

```json
{
  "policies": [
    {
      "category": "plumbing",
      "priority": "high",
      "responseMinutes": 60,
      "resolutionMinutes": 480,
      "calendarMode": "business_hours"
    },
    {
      "category": "fire_alarm",
      "priority": "critical",
      "responseMinutes": 15,
      "resolutionMinutes": 120,
      "calendarMode": "24_7"
    }
  ]
}
```

Allowed values:

```text
calendarMode=business_hours|24_7
```

### 8.10 Work Calendars Basic

| Method | Path | Purpose | Request | Response | Permission | Scope |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/projects/:projectId/work-calendar` | Get calendar | none | `WorkCalendar` | `calendar.view` | project |
| PUT | `/projects/:projectId/work-calendar` | Replace calendar | `UpdateWorkCalendarRequest` | `WorkCalendar` | `calendar.manage` | project |
| GET | `/projects/:projectId/holidays` | Holiday list | query | `Holiday[]` | `calendar.manage` | project |
| POST | `/projects/:projectId/holidays` | Create holiday | `CreateHolidayRequest` | `Holiday` | `calendar.manage` | project |
| PATCH | `/projects/:projectId/holidays/:holidayId` | Update holiday | `UpdateHolidayRequest` | `Holiday` | `calendar.manage` | project |
| DELETE | `/projects/:projectId/holidays/:holidayId` | Delete holiday | none | `ActionResponse` | `calendar.manage` | project |

Work calendar request:

```json
{
  "timezone": "Asia/Bangkok",
  "workingDays": [1, 2, 3, 4, 5],
  "workingHours": [
    {
      "dayOfWeek": 1,
      "startTime": "08:30",
      "endTime": "17:30"
    }
  ],
  "defaultCalendarMode": "business_hours"
}
```

Holiday request:

```json
{
  "date": "2026-07-28",
  "name": "Holiday",
  "isRecurring": false
}
```

### 8.11 Audit Logs Basic

| Method | Path | Purpose | Request | Response | Permission | Scope |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/audit-logs` | Audit log list | query | `AuditLog[]` | `audit.view` | project filter |

Filters:

```text
projectId
actorId
entityType
entityId
action
createdFrom
createdTo
page
limit
```

Audit log response:

```json
{
  "id": "uuid-or-bigint",
  "projectId": "uuid",
  "actor": {},
  "action": "ticket.status_updated",
  "entityType": "ticket",
  "entityId": "uuid",
  "before": {},
  "after": {},
  "createdAt": "2026-06-13T08:30:00.000Z"
}
```

## 9. Endpoint Error Codes

Auth:

```text
AUTH_INVALID_CREDENTIALS
AUTH_TOKEN_EXPIRED
AUTH_REFRESH_TOKEN_INVALID
AUTH_SESSION_REVOKED
```

Users/Roles:

```text
USER_NOT_FOUND
USER_EMAIL_ALREADY_EXISTS
USER_USERNAME_ALREADY_EXISTS
ROLE_NOT_FOUND
ROLE_KEY_ALREADY_EXISTS
PERMISSION_INVALID
```

Projects/scope:

```text
PROJECT_NOT_FOUND
PROJECT_ACCESS_DENIED
PROJECT_REQUIRED
```

Tickets:

```text
TICKET_NOT_FOUND
TICKET_INVALID_STATUS_TRANSITION
TICKET_REQUESTER_NOT_ALLOWED
TICKET_ASSIGNEE_INVALID
TICKET_ALREADY_CLOSED
TICKET_ALREADY_CANCELLED
TICKET_COMPLETION_REQUIREMENT_MISSING
```

Attachments:

```text
ATTACHMENT_NOT_FOUND
ATTACHMENT_ACCESS_DENIED
ATTACHMENT_FILE_TOO_LARGE
ATTACHMENT_MIME_NOT_ALLOWED
ATTACHMENT_SCAN_PENDING
ATTACHMENT_SCAN_FAILED
```

SLA/calendar:

```text
SLA_POLICY_INVALID
SLA_POLICY_DUPLICATE
WORK_CALENDAR_INVALID
HOLIDAY_NOT_FOUND
```

## 10. OpenAPI / Swagger Contract

OpenAPI เป็น contract กลางของ backend และ frontend

Rules:

- Swagger path: `/api/docs`
- OpenAPI JSON path: `/api/docs-json`
- Spec version: OpenAPI 3.1
- API title: `Maintix MVP API`
- API version: `1.0.0`
- ทุก endpoint ต้องมี:
  - summary
  - operationId
  - tags
  - request schema
  - response schema
  - error response schema
  - auth requirement
  - permission note
- DTO ใน NestJS ต้องเป็น source สำหรับ Swagger schema
- เอกสารนี้เป็น human-readable contract; Swagger JSON เป็น machine-readable contract หลัง scaffold

Required tags:

```text
Auth
Me
Projects
Users
Roles
Requester Policies
Dashboard
Tickets
Attachments
SLA Policies
Work Calendars
Audit Logs
```

## 11. MVP API Done Checklist

- [x] กำหนด endpoint ราย module แบบละเอียด
- [x] กำหนด request DTO ราย endpoint
- [x] กำหนด response schema ราย endpoint
- [x] กำหนด error response format มาตรฐาน
- [x] กำหนด error codes และ validation message pattern
- [x] กำหนด pagination format
- [x] กำหนด filter/search/sort format
- [x] กำหนด permission mapping ต่อ endpoint
- [x] กำหนด project scope rule ต่อ endpoint
- [x] กำหนด OpenAPI/Swagger spec เป็น contract กลาง
