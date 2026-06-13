# Maintix MVP Acceptance Criteria and UAT Checklist

เอกสารนี้กำหนด acceptance criteria, UAT checklist, fixture/sample data และ test scope สำหรับ Phase 1 MVP

ขอบเขตอ้างอิง:

- `MVP Scope.md`
- `MVP API Contract.md`
- `MVP Wireframes and Form Detail.md`
- `Backend Architecture.md`

## 1. MVP Acceptance Criteria

MVP ถือว่าพร้อมส่ง UAT เมื่อระบบทำ flow หลักได้ครบ:

```text
Login -> Create Ticket -> Assign -> Update Status -> Upload/Download Attachment -> Track SLA -> Close Ticket
```

### 1.1 Functional Acceptance

- ผู้ใช้ login/logout ได้ด้วย credential ที่ถูกต้อง
- ระบบ reject credential ที่ผิดด้วย error มาตรฐาน
- ผู้ใช้เห็นเฉพาะ project ที่ตนมีสิทธิ์
- Project switcher เปลี่ยน project context ได้
- Admin จัดการ user, role และ project membership พื้นฐานได้
- Requester Policy ควบคุมได้ว่า role ใดสร้าง ticket ได้ในแต่ละ project
- ผู้ไม่มีสิทธิ์สร้าง ticket ไม่เห็นปุ่ม create และ API ตอบ `403`
- ผู้มีสิทธิ์สร้าง ticket ได้ครบ field required และได้เลข ticket ตาม format
- Ticket list รองรับ search/filter/sort/pagination พื้นฐาน
- Ticket detail แสดงข้อมูลหลัก, SLA, assignee, timeline, comments และ attachments
- Supervisor/Admin assign หรือ reassign technician ได้
- Technician อัปเดตสถานะ ticket ที่ assign ให้ตนเองได้
- ระบบบังคับ status transition ตาม MVP rule
- ผู้ใช้ upload/download attachment ได้ตาม permission
- ระบบ validate file type และ file size
- SLA due date, SLA badge และ due soon/breached summary แสดงถูกต้องตาม policy/calendar
- Work calendar ตั้ง working days, working hours และ holidays ได้
- Dashboard basic แสดง KPI และ list สำคัญตาม project scope
- Audit log เก็บ action สำคัญของ MVP

### 1.2 Security / Permission Acceptance

- Endpoint ทั้งหมดใต้ `/api/v1` ต้อง authenticate ยกเว้น login/refresh
- User ที่ไม่มี project membership ห้ามเห็นหรือแก้ข้อมูล project นั้น
- Cross-project ticket access ต้องถูก block
- Role permission ต้องบังคับทั้ง UI และ API
- Password และ refresh token ต้องไม่เก็บเป็น plaintext
- Attachment download ต้องตรวจ permission ก่อนออก signed/download URL
- Error response ต้องไม่ leak stack trace หรือข้อมูลลับ

### 1.3 UX Acceptance

- หน้าจอ MVP ทุกหน้ามี loading, empty, error และ permission denied state
- Form validation แสดงใต้ field และมี summary ที่อ่านง่าย
- Create Ticket, Ticket Detail, Status Update และ Attachment Upload ใช้งานบน mobile ได้
- Ticket List บน mobile ใช้ card list แทน table
- Primary actions เห็นชัดและเปลี่ยนตาม permission/status
- Action สำคัญ เช่น close, cancel, deactivate และ delete attachment ต้องมี confirmation

### 1.4 API / Contract Acceptance

- Swagger เปิดได้ที่ `/api/docs`
- OpenAPI JSON เปิดได้ที่ `/api/docs-json`
- Endpoint, DTO, response, error และ permission ต้องตรงกับ `MVP API Contract.md`
- List response ต้องมี `data` และ `meta`
- Error response ต้องใช้ format มาตรฐาน
- Validation message ต้องตาม pattern ที่กำหนด

### 1.5 Non-Functional Acceptance

- API list endpoint รองรับ `limit` สูงสุด 100
- Upload endpoint ปฏิเสธไฟล์เกิน size limit
- ระบบต้องมี audit log สำหรับ create/update/assign/status/close/cancel/upload/download
- Test seed สามารถสร้างข้อมูลสำหรับ UAT ได้ซ้ำ
- Automated test ขั้นต่ำต้องผ่านก่อนเปิด UAT

## 2. UAT Checklist

ใช้ผลลัพธ์ `Pass / Fail / Blocked` พร้อม note และ screenshot ถ้าจำเป็น

### 2.1 Login / Logout

| ID | Scenario | Expected |
| --- | --- | --- |
| UAT-AUTH-001 | Login ด้วย username/email และ password ที่ถูกต้อง | เข้าระบบและไป `/dashboard` |
| UAT-AUTH-002 | Login ด้วย password ผิด | แสดง error และไม่เข้าระบบ |
| UAT-AUTH-003 | Logout | session ปัจจุบันถูก revoke และกลับไปหน้า login |
| UAT-AUTH-004 | เปิด protected route โดยไม่ login | redirect หรือแสดง unauthorized |
| UAT-AUTH-005 | Token หมดอายุและ refresh สำเร็จ | user ใช้งานต่อได้ |
| UAT-AUTH-006 | Refresh token ถูก revoke | user ต้อง login ใหม่ |

### 2.2 User / Role

| ID | Scenario | Expected |
| --- | --- | --- |
| UAT-USER-001 | Project Admin เปิด User List | เห็น user ใน project ที่มีสิทธิ์ |
| UAT-USER-002 | สร้าง user ใหม่พร้อม role และ project | user ถูกสร้างและ login ได้ |
| UAT-USER-003 | สร้าง user โดยไม่มี email และ username | validation error |
| UAT-USER-004 | สร้าง user email ซ้ำ | conflict error |
| UAT-USER-005 | แก้ role ของ user | permission เปลี่ยนตาม role |
| UAT-USER-006 | Deactivate user | user login ไม่ได้ |
| UAT-USER-007 | Reset password | user login ด้วย password ใหม่ได้ |
| UAT-ROLE-001 | เปิด Role List | เห็น role และ permission group |
| UAT-ROLE-002 | สร้าง role custom | role ใหม่ถูกสร้างพร้อม permission |
| UAT-ROLE-003 | แก้ permission role | user ใน role นั้นได้สิทธิ์ใหม่ |
| UAT-ROLE-004 | แก้ key ของ system role | ระบบไม่อนุญาต |

### 2.3 Requester Policy

| ID | Scenario | Expected |
| --- | --- | --- |
| UAT-POL-001 | Project Admin เปิด Requester Policy | เห็น role และ toggle ตาม project |
| UAT-POL-002 | เปิดสิทธิ์ Employee สร้าง ticket | Employee เห็นปุ่ม Create Ticket |
| UAT-POL-003 | ปิดสิทธิ์ Employee สร้าง ticket | Employee ไม่เห็นปุ่ม Create Ticket |
| UAT-POL-004 | Employee เรียก API create ticket หลังถูกปิดสิทธิ์ | API ตอบ `403 FORBIDDEN` |
| UAT-POL-005 | เปลี่ยน policy ใน Project A | Project B ไม่ได้รับผลกระทบ |

### 2.4 Ticket Create / List / Detail

| ID | Scenario | Expected |
| --- | --- | --- |
| UAT-TKT-001 | สร้าง ticket ด้วย required fields ครบ | ticket ถูกสร้างพร้อมเลข `TICKET-{PROJECT_CODE}-{YYYY}-{000001}` |
| UAT-TKT-002 | สร้าง ticket โดยไม่ใส่ description | validation error |
| UAT-TKT-003 | สร้าง ticket โดยไม่มี location ใดเลย | validation error |
| UAT-TKT-004 | สร้าง ticket พร้อม preferred access start/end | เวลาแสดงถูกต้องใน detail |
| UAT-TKT-005 | เปิด Ticket List | เห็น ticket ตาม project scope |
| UAT-TKT-006 | Search ด้วย ticket no. | เจอ ticket ที่ตรงกัน |
| UAT-TKT-007 | Filter status/priority/SLA | list แสดงผลถูกต้อง |
| UAT-TKT-008 | Sort createdAt desc/asc | ลำดับเปลี่ยนถูกต้อง |
| UAT-TKT-009 | Pagination | page และ total ถูกต้อง |
| UAT-TKT-010 | เปิด Ticket Detail | เห็น overview, SLA, assignee, timeline, attachment |
| UAT-TKT-011 | User project A เปิด ticket project B | ถูก block ตาม scope |
| UAT-TKT-012 | Closed ticket ถูกเปิดดู | ดูได้แต่ action แก้ไขถูก disable |

### 2.5 Assignment

| ID | Scenario | Expected |
| --- | --- | --- |
| UAT-ASG-001 | Supervisor assign ticket ให้ technician | assignee ถูกอัปเดตและ timeline มี event |
| UAT-ASG-002 | Assign ticket ใหม่ | status เปลี่ยนเป็น `assigned` |
| UAT-ASG-003 | Reassign ticket ที่ in progress โดยไม่ใส่ note | validation error |
| UAT-ASG-004 | Assign ให้ user ที่ไม่ใช่ technician หรืออยู่นอก project | validation/permission error |
| UAT-ASG-005 | Technician เห็น ticket ที่ assign ให้ตน | แสดงใน My Work |

### 2.6 Status Update

| ID | Scenario | Expected |
| --- | --- | --- |
| UAT-STS-001 | Technician เปลี่ยน `assigned` เป็น `in_progress` | status อัปเดตและ timeline มี event |
| UAT-STS-002 | เปลี่ยน `in_progress` เป็น `waiting` | status อัปเดต |
| UAT-STS-003 | เปลี่ยน `waiting` กลับ `in_progress` | status อัปเดต |
| UAT-STS-004 | เปลี่ยน `in_progress` เป็น `completed` พร้อม note | status อัปเดต |
| UAT-STS-005 | เปลี่ยน status แบบข้าม rule | error `TICKET_INVALID_STATUS_TRANSITION` |
| UAT-STS-006 | User ที่ไม่ใช่ assignee อัปเดต status โดยไม่มี permission | API ตอบ forbidden |
| UAT-STS-007 | Close ticket พร้อม resolution note | status เป็น `closed` และ action แก้ไขถูกปิด |
| UAT-STS-008 | Cancel ticket พร้อม reason | status เป็น `cancelled` และ action แก้ไขถูกปิด |

### 2.7 Attachment Upload / Download

| ID | Scenario | Expected |
| --- | --- | --- |
| UAT-ATT-001 | Upload image JPEG/PNG/WebP | upload สำเร็จและ preview ได้ |
| UAT-ATT-002 | Upload video MP4/MOV/WebM | upload สำเร็จและแสดง generic video icon |
| UAT-ATT-003 | Upload PDF/DOCX/XLSX | upload สำเร็จและแสดง document icon |
| UAT-ATT-004 | Upload MIME type ที่ไม่รองรับ | error `ATTACHMENT_MIME_NOT_ALLOWED` |
| UAT-ATT-005 | Upload file เกิน size limit | error `ATTACHMENT_FILE_TOO_LARGE` |
| UAT-ATT-006 | Download attachment ที่มีสิทธิ์ | ได้ signed/download URL |
| UAT-ATT-007 | Download attachment นอก project scope | ถูก block |
| UAT-ATT-008 | Delete attachment ที่มีสิทธิ์ | attachment ถูก soft delete |
| UAT-ATT-009 | Attachment download | audit log ถูกสร้าง |

### 2.8 SLA Basic

| ID | Scenario | Expected |
| --- | --- | --- |
| UAT-SLA-001 | ตั้ง SLA rule category + priority | rule ถูกบันทึก |
| UAT-SLA-002 | สร้าง ticket ที่ match SLA rule | `slaDueAt` ถูกคำนวณ |
| UAT-SLA-003 | Rule ซ้ำ category + priority | error `SLA_POLICY_DUPLICATE` |
| UAT-SLA-004 | Ticket ยังไม่ถึง due | SLA badge เป็น `on_track` |
| UAT-SLA-005 | Ticket ใกล้ due | SLA badge เป็น `due_soon` |
| UAT-SLA-006 | Ticket เกิน due | SLA badge เป็น `breached` และ dashboard count เพิ่ม |
| UAT-SLA-007 | Critical rule ใช้ `24_7` | คำนวณไม่สน working hours/holiday |
| UAT-SLA-008 | Business hours rule | คำนวณตาม work calendar และ holiday |

### 2.9 Work Calendar Basic

| ID | Scenario | Expected |
| --- | --- | --- |
| UAT-CAL-001 | ตั้ง timezone, working days, working hours | calendar ถูกบันทึก |
| UAT-CAL-002 | End time ก่อน start time | validation error |
| UAT-CAL-003 | เพิ่ม holiday | holiday ถูกบันทึกและแสดงใน list |
| UAT-CAL-004 | แก้ holiday | ข้อมูลถูกอัปเดต |
| UAT-CAL-005 | ลบ holiday | holiday ถูกลบ/ไม่แสดงใน list |
| UAT-CAL-006 | SLA business hours ข้าม holiday | due date เลื่อนไปตาม calendar |

### 2.10 Dashboard Basic

| ID | Scenario | Expected |
| --- | --- | --- |
| UAT-DSH-001 | เปิด Dashboard | เห็น KPI new/in progress/due soon/breached/unassigned/my work |
| UAT-DSH-002 | คลิก KPI breached | ไป Ticket List พร้อม filter breached |
| UAT-DSH-003 | Technician เปิด Dashboard | เห็น My Open Tickets ของตน |
| UAT-DSH-004 | Supervisor เปิด Dashboard | เห็น Unassigned Tickets |
| UAT-DSH-005 | เปลี่ยน project | KPI เปลี่ยนตาม project scope |

## 3. Fixture / Sample Data

### 3.1 Organization และ Projects

| Type | Code | Name |
| --- | --- | --- |
| Organization | ORG001 | Maintix Demo Organization |
| Project | PRJ001 | Maintix Tower |
| Project | PRJ002 | Maintix Village |

### 3.2 Users

| Username | Role | Projects | Purpose |
| --- | --- | --- | --- |
| superadmin | Super Admin | PRJ001, PRJ002 | global admin test |
| projectadmin1 | Project Admin | PRJ001 | project admin scope |
| manager1 | Manager | PRJ001 | dashboard/SLA/close |
| supervisor1 | Supervisor | PRJ001 | assignment/status |
| tech_plumbing1 | Technician | PRJ001 | assigned work |
| tech_electric1 | Technician | PRJ001 | assigned work |
| juristic1 | Juristic / Building Admin | PRJ001 | requester |
| employee1 | Employee | PRJ001 | requester own ticket |
| projectadmin2 | Project Admin | PRJ002 | cross-project negative test |

Default password for seed only:

```text
ChangeMe123!
```

### 3.3 Requester Policy Seed

PRJ001:

```text
juristic=true
building_admin=true
employee=true
resident=false
tenant=false
```

PRJ002:

```text
juristic=true
building_admin=true
employee=false
resident=false
tenant=false
```

### 3.4 SLA / Calendar Seed

Work calendar PRJ001:

```text
timezone=Asia/Bangkok
workingDays=Mon,Tue,Wed,Thu,Fri
workingHours=08:30-17:30
holiday=2026-07-28
```

SLA rules PRJ001:

| Category | Priority | Response min | Resolution min | Calendar mode |
| --- | --- | --- | --- | --- |
| plumbing | high | 60 | 480 | business_hours |
| electrical | medium | 120 | 960 | business_hours |
| fire_alarm | critical | 15 | 120 | 24_7 |

### 3.5 Ticket Seed

| Ticket | Project | Status | Priority | Assignee | Purpose |
| --- | --- | --- | --- | --- | --- |
| TICKET-PRJ001-2026-000001 | PRJ001 | new | high | none | unassigned flow |
| TICKET-PRJ001-2026-000002 | PRJ001 | assigned | medium | tech_plumbing1 | technician my work |
| TICKET-PRJ001-2026-000003 | PRJ001 | in_progress | high | tech_plumbing1 | status update |
| TICKET-PRJ001-2026-000004 | PRJ001 | completed | low | tech_electric1 | close flow |
| TICKET-PRJ001-2026-000005 | PRJ001 | overdue | critical | tech_electric1 | breached SLA |
| TICKET-PRJ002-2026-000001 | PRJ002 | new | medium | none | cross-project scope |

### 3.6 Attachment Seed

ใช้ไฟล์ตัวอย่างขนาดเล็ก:

- `sample-image.jpg`
- `sample-video.mp4`
- `sample-document.pdf`
- `sample-sheet.xlsx`
- `blocked-file.exe` สำหรับ negative test

## 4. Automated Test Scope

### 4.1 Unit Tests

Auth:

- password hash/verify
- refresh token hash/rotation validation

Permission:

- role permission check
- project membership check
- requester policy check

Tickets:

- document number generation
- required field validation
- status transition validation
- closed/cancelled read-only rule

SLA/Calendar:

- business hours due date calculation
- 24/7 due date calculation
- holiday exclusion
- due soon/breached status calculation

Attachments:

- MIME allowlist validation
- file size validation

### 4.2 Integration Tests

Auth/API:

- login/logout/refresh with DB session
- protected endpoint without token

Users/Roles:

- create/update/deactivate user
- role permission update
- project membership replacement

Requester Policy:

- update policy
- create ticket allowed/forbidden by policy

Tickets:

- create ticket transaction creates ticket no. and audit log
- list ticket filters by project scope
- assign ticket creates timeline/audit
- status update enforces transition
- close/cancel locks ticket

Attachments:

- upload stores metadata and links to ticket
- download checks permission and creates audit log
- delete soft deletes attachment

SLA/Calendar:

- update calendar
- update SLA rule
- ticket creation calculates SLA due date

Dashboard:

- summary counts match ticket fixture
- my work respects current user

Audit:

- query audit log by project/entity/action

### 4.3 E2E Tests

E2E smoke:

1. Login as `projectadmin1`
2. Create `employee1`
3. Confirm requester policy allows employee
4. Login as `employee1`
5. Create ticket with attachment
6. Login as `supervisor1`
7. Assign ticket to `tech_plumbing1`
8. Login as `tech_plumbing1`
9. Update status to `in_progress`
10. Upload before/after evidence
11. Update status to `completed`
12. Login as `supervisor1`
13. Close ticket
14. Confirm dashboard count and audit log

E2E negative:

1. Login as `projectadmin2`
2. Try opening PRJ001 ticket detail
3. Expect forbidden/not found
4. Try download PRJ001 attachment
5. Expect forbidden/not found

## 5. UAT Exit Criteria

UAT ถือว่าผ่านเมื่อ:

- Critical UAT scenarios pass 100%
- High priority scenarios pass อย่างน้อย 95%
- ไม่มี blocker ด้าน login, permission, create ticket, assignment, status update, attachment, SLA และ close ticket
- Known issues ที่เหลือมี workaround และไม่ทำให้ flow หลักหยุด
- Swagger และ seed data ตรงกับเอกสาร contract
- ผู้ใช้ตัวแทนอย่างน้อย Project Admin, Supervisor, Technician และ Requester ทดสอบ flow หลักครบ

## 6. Traceability Matrix

| MVP module | API contract | Wireframe/form | UAT section |
| --- | --- | --- | --- |
| Auth | `8.1 Auth และ Me` | `3.1 Login` | `2.1 Login / Logout` |
| Users/Roles | `8.3 Users`, `8.4 Roles` | `3.10`, `3.11`, `4.2`, `4.3` | `2.2 User / Role` |
| Requester Policy | `8.5 Requester Policies` | `3.12`, `4.4` | `2.3 Requester Policy` |
| Tickets | `8.7 Tickets` | `3.4`, `3.5`, `3.6`, `4.5` | `2.4 Ticket Create / List / Detail` |
| Assignment | `8.7 Tickets` | `3.7`, `4.6` | `2.5 Assignment` |
| Status Update | `8.7 Tickets` | `3.8`, `4.7`, `4.8`, `4.9` | `2.6 Status Update` |
| Attachments | `8.8 Ticket Attachments` | `3.9`, `4.10` | `2.7 Attachment Upload / Download` |
| SLA | `8.9 SLA Policies Basic` | `3.13`, `4.11` | `2.8 SLA Basic` |
| Work Calendar | `8.10 Work Calendars Basic` | `3.14`, `4.12` | `2.9 Work Calendar Basic` |
| Dashboard | `8.6 Dashboard` | `3.3` | `2.10 Dashboard Basic` |
