# Maintix MVP Wireframes and Form Detail

เอกสารนี้กำหนด wireframe, form detail, state, responsive behavior, component variants และ permission matrix สำหรับ Phase 1 MVP

ขอบเขตอ้างอิง:

- `MVP Scope.md`
- `MVP API Contract.md`
- `Frontend UX/UI Design.md`

## 1. Design Baseline

MVP ใช้รูปแบบ operational web app:

- Desktop เป็นหลักสำหรับ Project Admin, Manager และ Supervisor
- Mobile รองรับ Create Ticket, Ticket Detail, Status Update และ Attachment Upload
- Layout ต้องหนาแน่นพอสำหรับงานประจำวัน แต่ไม่ซับซ้อนเกิน MVP
- ใช้ drawer/modal สำหรับ action สั้น เช่น assign, update status, upload attachment
- ใช้ table บน desktop และ card list บน mobile

## 2. MVP Routes และ Screen Ownership

| Route | Screen | Primary roles | Purpose |
| --- | --- | --- | --- |
| `/login` | Login | ทุก role | เข้าระบบ |
| `/dashboard` | Dashboard basic | Admin, Manager, Supervisor, Technician | เห็นงานที่ต้องจัดการวันนี้ |
| `/tickets` | Ticket List | ทุก role ที่มี ticket permission | ค้นหา/กรอง/ติดตาม ticket |
| `/tickets/new` | Create Ticket | Juristic, Building Admin, Employee และ role ที่ policy อนุญาต | สร้างใบแจ้งซ่อม |
| `/tickets/:id` | Ticket Detail | ผู้มีสิทธิ์ดู ticket | ดูรายละเอียด, timeline, attachment, action |
| `/settings/users` | User Basic | Super Admin, Project Admin | จัดการผู้ใช้ |
| `/settings/roles` | Role Basic | Super Admin, Project Admin | จัดการ role/permission พื้นฐาน |
| `/settings/requester-policies` | Requester Policy | Super Admin, Project Admin | ตั้ง role ที่แจ้งซ่อมได้ |
| `/settings/sla` | SLA Basic | Super Admin, Project Admin, Manager | ตั้ง SLA rule พื้นฐาน |
| `/settings/calendar` | Work Calendar Basic | Super Admin, Project Admin, Manager | ตั้งเวลาทำงานและวันหยุด |

Modal/drawer:

| Component | Used by | Purpose |
| --- | --- | --- |
| Assign Technician Drawer | Ticket List, Ticket Detail | มอบหมาย/เปลี่ยนผู้รับผิดชอบ |
| Status Update Drawer | Ticket Detail, mobile action | อัปเดตสถานะพร้อม note |
| Attachment Upload Drawer | Create Ticket, Ticket Detail | แนบรูป/วิดีโอ/เอกสาร |
| Advanced Filter Drawer | Ticket List | กรอง ticket แบบละเอียด |
| Confirm Close/Cancel Dialog | Ticket Detail | ยืนยัน action สำคัญ |

## 3. Wireframes

### 3.1 Login

```text
┌──────────────────────────────────────────────┐
│ Maintix                                      │
│ ระบบบริหารงานซ่อมบำรุง                      │
│                                              │
│ Email / Username                             │
│ [__________________________________________] │
│ Password                                     │
│ [__________________________________________] │
│                                              │
│ [ Login ]                                    │
│                                              │
│ Error / loading message area                 │
└──────────────────────────────────────────────┘
```

Behavior:

- Login button disabled ระหว่าง submit
- Error แสดงใต้ form เช่น invalid credentials
- หลัง login ไป `/dashboard`
- ถ้ามี project เดียวให้เลือก project อัตโนมัติ

### 3.2 App Shell

Desktop:

```text
┌───────────────┬──────────────────────────────────────────────┐
│ Sidebar       │ Top Bar                                      │
│ Dashboard     │ [Project Switcher] [Search] [+ Create] [User]│
│ Tickets       ├──────────────────────────────────────────────┤
│ Settings      │ Page Header                                  │
│               │ Filter / Summary / Main Content              │
└───────────────┴──────────────────────────────────────────────┘
```

Mobile:

```text
┌────────────────────────────┐
│ Top Bar / Project / Menu   │
├────────────────────────────┤
│ Page content               │
├────────────────────────────┤
│ Bottom nav: Home Tickets + │
└────────────────────────────┘
```

Behavior:

- Desktop sidebar fixed
- Tablet sidebar collapsible
- Mobile ใช้ hamburger หรือ bottom nav สำหรับ Dashboard, Tickets, Create
- Quick create แสดงเฉพาะ role ที่สร้าง ticket ได้

### 3.3 Dashboard Basic

Desktop:

```text
Page: Dashboard
[Project] [Date range]

┌────────────┬──────────────┬──────────────┬──────────────┐
│ New        │ In Progress  │ Due Soon     │ Breached     │
└────────────┴──────────────┴──────────────┴──────────────┘

┌─────────────────────────────┬─────────────────────────────┐
│ Unassigned Tickets          │ My Open Tickets              │
│ table/list                  │ table/list                   │
└─────────────────────────────┴─────────────────────────────┘

┌─────────────────────────────┐
│ Recent Activity             │
└─────────────────────────────┘
```

Mobile:

```text
KPI cards 2 columns
My Open Tickets card list
Unassigned Tickets card list
Recent Activity compact list
```

Behavior:

- KPI card click ไป `/tickets` พร้อม filter
- Technician เห็น `My Open Tickets` เป็นหลัก
- Supervisor เห็น `Unassigned Tickets` เด่นกว่า

### 3.4 Ticket List

Desktop:

```text
Page: Tickets                         [Create Ticket]
[Search] [Status] [Priority] [Assignee] [SLA] [More Filters]

┌──────────────┬──────────┬──────────┬─────────┬──────────┬──────────┬────────┐
│ Ticket No.   │ Location │ Category │ Priority│ Status   │ SLA      │ Action │
├──────────────┼──────────┼──────────┼─────────┼──────────┼──────────┼────────┤
│ TICKET-...   │ A/12/1201│ Plumbing │ High    │ Assigned │ 3h left  │ ...    │
└──────────────┴──────────┴──────────┴─────────┴──────────┴──────────┴────────┘
[Bulk actions]                                            [Pagination]
```

Mobile:

```text
[Search] [Filter]
┌────────────────────────────┐
│ TICKET-...     High        │
│ A/12/1201                  │
│ Assigned       3h left     │
│ Assignee: Somchai          │
└────────────────────────────┘
```

Behavior:

- Column แรก link ไป detail
- Bulk assign เฉพาะ Supervisor/Admin
- Create button ซ่อนถ้า requester policy ไม่อนุญาต

### 3.5 Create Ticket

Desktop:

```text
Page: Create Ticket

┌─────────────────────────────┬─────────────────────────────┐
│ Basic Information           │ Location                    │
│ Project                     │ Building / Floor            │
│ Requester / Contact         │ Unit / Area                  │
│ Category / Priority         │ Preferred access time        │
└─────────────────────────────┴─────────────────────────────┘

┌───────────────────────────────────────────────────────────┐
│ Problem Description                                       │
│ Attachment Upload                                         │
└───────────────────────────────────────────────────────────┘

[Cancel] [Submit Ticket]
```

Mobile step form:

```text
Step 1 Location
Step 2 Problem
Step 3 Contact
Step 4 Attachment + Review
```

Behavior:

- MVP submit สร้าง ticket ทันที ยังไม่ต้องมี autosave draft
- ถ้า upload fail ให้ ticket form ยังอยู่ ไม่ล้างข้อมูล
- Review summary แสดงก่อน submit บน mobile ถ้าฟอร์มยาว

### 3.6 Ticket Detail

Desktop:

```text
Page: TICKET-PRJ001-2026-000001
[Status Badge] [Priority] [SLA Countdown]        [Assign] [Update Status] [Close]

┌─────────────────────────────┬─────────────────────────────┐
│ Overview                    │ Right Summary               │
│ - Location                  │ - Project                   │
│ - Requester                 │ - Assignee                  │
│ - Description               │ - Created / Updated         │
│ - Preferred access          │ - SLA due                   │
└─────────────────────────────┴─────────────────────────────┘

Tabs: Timeline | Attachments | Comments | Audit
┌───────────────────────────────────────────────────────────┐
│ Tab content                                                │
└───────────────────────────────────────────────────────────┘
```

Mobile:

```text
Ticket no + Status + SLA
Primary action sticky bottom
Overview accordion
Timeline
Attachments
Comments
```

Behavior:

- Action bar เปลี่ยนตาม role/status
- Closed/Cancelled เป็น read-only
- Timeline แสดง status change, assign, comment, attachment

### 3.7 Assignment Drawer

```text
Drawer: Assign Technician

Ticket summary
Assigned technician
[ Search technician / select ]
Note
[___________________________]

[Cancel] [Assign]
```

Behavior:

- แสดง technician ที่อยู่ project เดียวกันและ active
- Reassign ต้องบันทึก note ถ้า ticket กำลัง in progress
- หลัง assign ticket status เป็น `assigned` ถ้ายังเป็น `new` หรือ `acknowledged`

### 3.8 Status Update Drawer

```text
Drawer: Update Status

Current status: Assigned
Next status
[ In Progress v ]
Note
[___________________________]
Attach evidence
[ Upload ]

[Cancel] [Update]
```

Allowed MVP transitions:

```text
new -> acknowledged -> assigned -> in_progress -> waiting -> in_progress
in_progress -> completed -> closed
new/acknowledged/assigned/in_progress/waiting -> cancelled
```

Behavior:

- `completed` ต้องมี note หรือ attachment ถ้า project policy เปิด
- `closed` ใช้ Confirm Close Dialog
- Technician เห็นเฉพาะ ticket ที่ assign ให้ตนเอง เว้นแต่มี permission เพิ่ม

### 3.9 Attachment Upload Drawer

```text
Drawer: Upload Attachment

Drop zone / camera button
Attachment type: image / video / document
Description
Upload queue with progress

[Cancel] [Upload]
```

Behavior:

- Mobile แสดง Take Photo / Record Video / Choose File
- File validation ทำก่อน upload
- Upload progress ต้องไม่ block การอ่าน ticket detail
- Video แสดง generic video icon ใน MVP

### 3.10 User Basic

```text
Page: Users                                  [Create User]
[Search] [Role] [Project] [Active]

Table:
Name | Email/Username | Role | Projects | Active | Action

Drawer: Create/Edit User
Basic info
Login info
Role
Project access
Status
```

Behavior:

- Deactivate ต้อง confirm
- Reset password เป็น action แยก
- Project Admin แก้เฉพาะ user ที่มี project ร่วมกันและ project ที่ตน manage ได้

### 3.11 Role Basic

```text
Page: Roles                                  [Create Role]
Role list

Detail panel:
Role name
Permission groups:
[ ] Dashboard
[ ] Ticket
[ ] User
[ ] SLA
[ ] Calendar
```

Behavior:

- System role สำคัญแก้ key ไม่ได้
- Permission ใช้ group checkbox และดูรายการย่อยได้
- ห้ามลบ role ที่มี user ใช้อยู่ใน MVP

### 3.12 Requester Policy

```text
Page: Requester Policy
[Project Switcher]

Role                         Can create ticket
Juristic                     [on]
Building Admin               [on]
Employee                     [on]
Resident                     [off]
Tenant                       [off]

[Save]
```

Behavior:

- Save แทนที่ policy ของ project
- ถ้าปิด role ที่ใช้อยู่ ไม่กระทบ ticket เดิม

### 3.13 SLA Basic

```text
Page: SLA Settings
[Project]

Category | Priority | Response min | Resolution min | Calendar mode | Action
Plumbing | High     | 60           | 480            | Business hours|

[Add Rule] [Save]
```

Behavior:

- ห้าม rule ซ้ำ category + priority
- Preview due date ใช้ตรวจ rule ได้
- Critical rule เลือก `24_7` ได้

### 3.14 Work Calendar Basic

```text
Page: Work Calendar
[Project]

Timezone: Asia/Bangkok
Working days: Mon Tue Wed Thu Fri
Working hours:
Day | Start | End

Holidays:
Date | Name | Recurring | Action

[Save Calendar] [Add Holiday]
```

Behavior:

- เวลา end ต้องมากกว่า start
- Holiday ใช้คำนวณ SLA business hours
- Calendar mode `24_7` ไม่สน working hours/holiday ในการนับ SLA

## 4. MVP Form Detail

### 4.1 Login Form

| Field | Required | Type | Validation |
| --- | --- | --- | --- |
| emailOrUsername | yes | text | max 255 |
| password | yes | password | min 8 by policy |

Submit:

- `POST /api/v1/auth/login`

### 4.2 User Form

| Field | Required | Type | Validation |
| --- | --- | --- | --- |
| fullName | yes | text | max 255 |
| email | conditional | email | unique, max 255 |
| username | conditional | text | unique, max 100 |
| phone | no | text | max 50 |
| password | create only | password | min 8 |
| roleId | yes | lookup | UUID |
| projectIds | yes | multi-select | at least 1 |
| isActive | yes | toggle | boolean |

Rule:

- ต้องมี `email` หรือ `username` อย่างน้อยหนึ่งค่า
- `projectIds` ต้องอยู่ใน project ที่ผู้ทำรายการ manage ได้

### 4.3 Role Form

| Field | Required | Type | Validation |
| --- | --- | --- | --- |
| name | yes | text | max 100 |
| key | yes | text | lowercase snake_case, unique |
| description | no | textarea | max 500 |
| permissionKeys | yes | checkbox group | at least 1 |

Rule:

- System role เปลี่ยน `key` ไม่ได้
- Permission key ต้องอยู่ใน permission catalog

### 4.4 Requester Policy Form

| Field | Required | Type | Validation |
| --- | --- | --- | --- |
| projectId | yes | project switcher | UUID |
| policies[].roleKey | yes | fixed role key | allowed role |
| policies[].canCreateTicket | yes | toggle | boolean |

Default:

```text
juristic=true
building_admin=true
employee=true
resident=false
tenant=false
```

### 4.5 Repair Request / Ticket Form

| Field | Required | Type | Validation |
| --- | --- | --- | --- |
| projectId | yes | project switcher | UUID, membership |
| buildingId | conditional | lookup | UUID |
| floor | no | text | max 50 |
| unitText | conditional | text | max 100 |
| areaText | conditional | text | max 255 |
| requesterName | yes | text | max 255 |
| requesterPhone | no | text | max 50 |
| requesterEmail | no | email | max 255 |
| category | yes | select | allowed category |
| priority | yes | select | critical/high/medium/low |
| description | yes | textarea | max 5000 |
| preferredAccessStartAt | no | datetime | before end |
| preferredAccessEndAt | no | datetime | after start |
| attachments | no | files | allowed type/size |

Rule:

- ต้องมี location อย่างน้อยหนึ่งค่า: `buildingId`, `unitText` หรือ `areaText`
- ต้องผ่าน requester policy ก่อน submit
- ถ้ามี preferred access ต้องกรอก start/end เป็นคู่

Submit:

- `POST /api/v1/tickets`
- Attachment upload ใช้ `POST /api/v1/tickets/:id/attachments` หลังสร้าง ticket

### 4.6 Ticket Assignment Form

| Field | Required | Type | Validation |
| --- | --- | --- | --- |
| ticketId | yes | hidden/path | UUID |
| assignedToId | yes | technician lookup | active user in project |
| note | conditional | textarea | required on reassign in progress, max 1000 |

Submit:

- `POST /api/v1/tickets/:id/assign`

### 4.7 Ticket Status Update Form

| Field | Required | Type | Validation |
| --- | --- | --- | --- |
| ticketId | yes | hidden/path | UUID |
| status | yes | select | allowed next status |
| note | conditional | textarea | max 2000 |
| attachments | no | files | allowed type/size |

Rule:

- `completed` ต้องมี note หรือ attachment ถ้า project policy เปิด
- `closed` ใช้ Close Ticket Form
- `cancelled` ใช้ Cancel Ticket Form

Submit:

- `POST /api/v1/tickets/:id/status`

### 4.8 Close Ticket Form

| Field | Required | Type | Validation |
| --- | --- | --- | --- |
| ticketId | yes | hidden/path | UUID |
| resolutionNote | yes | textarea | max 2000 |
| closedAt | no | datetime | default now |

Submit:

- `POST /api/v1/tickets/:id/close`

### 4.9 Cancel Ticket Form

| Field | Required | Type | Validation |
| --- | --- | --- | --- |
| ticketId | yes | hidden/path | UUID |
| reason | yes | textarea | max 2000 |

Submit:

- `POST /api/v1/tickets/:id/cancel`

### 4.10 Attachment Upload Form

| Field | Required | Type | Validation |
| --- | --- | --- | --- |
| file | yes | file | allowed MIME, max size |
| attachmentType | yes | select | image/video/document |
| description | no | textarea | max 500 |

Allowed MVP MIME:

```text
image/jpeg
image/png
image/webp
video/mp4
video/quicktime
video/webm
application/pdf
application/vnd.openxmlformats-officedocument.wordprocessingml.document
application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
```

### 4.11 SLA Policy Basic Form

| Field | Required | Type | Validation |
| --- | --- | --- | --- |
| projectId | yes | project switcher | UUID |
| category | yes | select | allowed category |
| priority | yes | select | critical/high/medium/low |
| responseMinutes | yes | number | min 1 |
| resolutionMinutes | yes | number | min responseMinutes |
| calendarMode | yes | segmented control | business_hours/24_7 |

Rule:

- ห้ามซ้ำ `projectId + category + priority`

### 4.12 Work Calendar Basic Form

| Field | Required | Type | Validation |
| --- | --- | --- | --- |
| projectId | yes | project switcher | UUID |
| timezone | yes | select | default Asia/Bangkok |
| workingDays | yes | checkbox group | at least 1 |
| workingHours[].dayOfWeek | yes | number/select | 1-7 |
| workingHours[].startTime | yes | time | HH:mm |
| workingHours[].endTime | yes | time | after start |
| defaultCalendarMode | yes | segmented control | business_hours/24_7 |

Holiday fields:

| Field | Required | Type | Validation |
| --- | --- | --- | --- |
| date | yes | date | YYYY-MM-DD |
| name | yes | text | max 255 |
| isRecurring | yes | toggle | boolean |

## 5. Document Number และ Export Layout

MVP formal running number:

```text
TICKET-{PROJECT_CODE}-{YYYY}-{000001}
```

Rules:

- Reserve number เมื่อ create ticket สำเร็จ
- ห้ามนำเลข ticket ที่ถูก cancel กลับมาใช้
- Sequence แยกตาม project และปี
- Prefix ใช้ `TICKET`
- Draft ticket ยังไม่อยู่ใน MVP

MVP export/template decision:

- MVP ยังไม่สร้าง `.docx` template จริง
- MVP ยังไม่สร้าง `.xlsx` import/export template จริง
- Ticket PDF layout ออกแบบไว้เป็น baseline สำหรับ phase ถัดไป แต่ยังไม่เป็น required deliverable ของ MVP scaffold

Ticket PDF layout draft:

```text
Header:
  Logo / Project name / Document title / Ticket no.

Section 1: Request information
  Requester, contact, created by, created at

Section 2: Location and problem
  Project, building, floor, unit/area, category, priority, description

Section 3: Assignment and SLA
  Assignee, status, SLA due, completed/closed timestamp

Section 4: Evidence
  Image thumbnails, attachment list

Section 5: Timeline
  Status changes, comments, important actions

Footer:
  Printed by, printed at, page number
```

## 6. MVP Approval / Action Matrix

MVP ไม่มี formal approval workflow สำหรับ ticket แต่ใช้ permission-based action control

| Action | Super Admin | Project Admin | Manager | Supervisor | Technician | Juristic / Building Admin | Employee |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Create ticket | yes | yes | yes | yes | no default | policy | policy |
| View all project tickets | yes | yes | yes | yes | no default | yes by project | no |
| View assigned ticket | yes | yes | yes | yes | yes | yes | no |
| View own ticket | yes | yes | yes | yes | yes | yes | yes |
| Edit ticket main fields | yes | yes | yes | yes | no | own/open ticket | own/open ticket |
| Assign/reassign | yes | yes | no default | yes | no | no | no |
| Update status | yes | yes | yes | yes | assigned only | own/open ticket limited | own/open ticket limited |
| Close ticket | yes | yes | yes | yes | no default | no default | no |
| Cancel ticket | yes | yes | yes | yes | no | own/open ticket limited | own/open ticket limited |
| Upload attachment | yes | yes | yes | yes | assigned only | own/project ticket | own ticket |
| Download attachment | yes | yes | yes | yes | assigned/project scope | project scope | own ticket |
| Manage requester policy | yes | yes | no default | no | no | no | no |
| Manage SLA/calendar | yes | yes | yes | no | no | no | no |
| View audit log | yes | yes | yes | no default | no | no | no |

Notes:

- `policy` หมายถึงขึ้นกับ Requester Policy ของ project
- `own/open ticket limited` หมายถึงแก้ได้เฉพาะ ticket ของตนที่ยังไม่ closed/cancelled และเฉพาะ field/action ที่กำหนด
- สิทธิ์จริงต้อง map กับ permission key ใน `MVP API Contract.md`

## 7. Page States

ทุก MVP screen ต้องมี state เหล่านี้:

| State | Behavior |
| --- | --- |
| Loading | skeleton สำหรับ table/card/form, action button แสดง spinner |
| Empty | ข้อความสั้นและ primary action ที่เหมาะสม |
| Error | แสดง message, requestId ถ้ามี, ปุ่ม retry |
| Permission denied | บอกว่าไม่มีสิทธิ์และเสนอทางกลับ dashboard/list |
| Validation error | แสดงใต้ field และสรุปด้านบน form |
| Offline/connection error | เก็บ form state ไว้และให้ retry |

ตัวอย่าง empty state:

- Ticket List: "ยังไม่มี ticket ที่ตรงกับ filter"
- Dashboard My Work: "ยังไม่มีงานที่ต้องทำตอนนี้"
- Attachments: "ยังไม่มีเอกสารแนบ"
- Users: "ยังไม่มีผู้ใช้ใน project นี้"

## 8. Responsive Behavior

| Screen | Desktop | Mobile |
| --- | --- | --- |
| Login | centered narrow form | full-width form with safe spacing |
| App Shell | sidebar + top bar | top bar + bottom nav/hamburger |
| Dashboard | KPI row + 2-column panels | KPI 2-column + stacked lists |
| Ticket List | data table | card list |
| Create Ticket | 2-column sections | step form |
| Ticket Detail | overview + right summary + tabs | stacked sections + sticky action |
| Assignment | right drawer | bottom sheet/fullscreen sheet |
| Status Update | right drawer | bottom sheet/fullscreen sheet |
| User/Role | table + drawer | list + fullscreen form |
| Settings | table/form split where useful | stacked form |

Mobile constraints:

- Primary action sticky bottom เฉพาะ Create Ticket และ Ticket Detail
- Upload controls ต้องเข้าถึง camera/gallery ได้
- Filter ใช้ drawer ไม่เบียด list
- Table columns ต้องไม่ย่อจนอ่านไม่ได้ ให้เปลี่ยนเป็น card

## 9. Component Variants

### 9.1 Status Badge

| Value | Label | Tone |
| --- | --- | --- |
| new | New | blue |
| acknowledged | Acknowledged | blue |
| assigned | Assigned | slate |
| in_progress | In Progress | amber |
| waiting | Waiting | orange |
| completed | Completed | green |
| closed | Closed | green |
| cancelled | Cancelled | gray |
| overdue | Overdue | red |

### 9.2 Priority Badge

| Value | Label | Tone |
| --- | --- | --- |
| critical | Critical | red |
| high | High | orange |
| medium | Medium | amber |
| low | Low | slate |

### 9.3 SLA Badge

| Value | Label | Tone | Display |
| --- | --- | --- | --- |
| on_track | On Track | green | due date + remaining time |
| due_soon | Due Soon | amber | remaining time emphasized |
| breached | Breached | red | overdue duration |

### 9.4 Action Buttons

| Action | Variant | Notes |
| --- | --- | --- |
| Create Ticket | primary | text + icon |
| Assign | secondary | hidden if no permission |
| Update Status | primary | context action |
| Close | primary/green | confirm required |
| Cancel | danger/outline | confirm required |
| Upload | secondary | progress state |
| Delete attachment | danger/icon | confirm required |
| Reset password | secondary | confirm required |
| Save settings | primary | disabled if unchanged |

## 10. Implementation Notes For Next Step

- API contract อยู่ใน `MVP API Contract.md`
- Wireframe นี้เป็น text wireframe สำหรับเริ่ม scaffold UI
- ลำดับถัดไปควรทำ acceptance criteria และ UAT โดยอ้างอิง flow และ states ในเอกสารนี้
- `.docx` และ `.xlsx` template จริงยังไม่ถูกสร้างใน MVP design รอบนี้
