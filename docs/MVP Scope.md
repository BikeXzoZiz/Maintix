# Maintix MVP Scope

เอกสารนี้กำหนดขอบเขต Phase 1 MVP ให้ชัดก่อนทำ API contract, wireframe, UAT และ scaffold project

## 1. MVP Goal

MVP ต้องทำให้ทีมอาคารใช้งานกระบวนการแจ้งซ่อมพื้นฐานได้ครบวงจร:

```text
Login -> Create Ticket -> Assign -> Update Status -> Attach Evidence -> Track SLA -> Close Ticket
```

ระบบต้องรองรับหลายโครงการภายในองค์กรเดียว, role/permission พื้นฐาน, requester policy, dashboard พื้นฐาน และ work calendar สำหรับ SLA

## 2. In Scope Modules

### 2.1 Authentication

รวมใน MVP:

- Login
- Logout
- Current user profile
- Refresh token แบบเก็บ hash ใน DB
- Password hash
- Basic session revoke เมื่อ logout

ยังไม่รวม:

- SSO
- MFA
- Passwordless login
- Resident/Tenant self-registration

### 2.2 User / Role Basic

รวมใน MVP:

- User list
- Create/edit/deactivate user
- Reset password โดย admin
- Role list
- Assign role ให้ user
- Assign project access ให้ user
- Permission set พื้นฐานตาม module

Role ขั้นต่ำ:

- Super Admin
- Project Admin
- Manager
- Supervisor
- Technician
- Juristic / Building Admin
- Employee

ยังไม่รวม:

- Custom role builder ขั้นสูง
- Fine-grained permission matrix ราย field
- Vendor user
- Resident/Tenant portal

### 2.3 Project Context

รวมใน MVP:

- Default organization
- Project list สำหรับ scope ข้อมูล
- Project switcher ใน app shell
- User-project membership

ยังไม่รวม:

- Multi-tenant หลายบริษัทแบบเปิดใช้งานจริง
- Organization switcher
- Tenant billing/branding

### 2.4 Requester Policy

รวมใน MVP:

- ตั้งค่า role ที่สร้าง ticket ได้ราย project
- ค่า default:
  - Juristic: เปิด
  - Building Admin: เปิด
  - Employee: เปิด
  - Resident: ปิด
  - Tenant: ปิด
- ซ่อนปุ่มสร้าง ticket ถ้าไม่มีสิทธิ์
- API ตอบ `403 Forbidden` ถ้าเรียกสร้าง ticket โดยไม่มีสิทธิ์

### 2.5 Dashboard Basic

รวมใน MVP:

- จำนวน ticket ใหม่
- จำนวน ticket กำลังดำเนินการ
- จำนวน ticket เกิน SLA
- จำนวน ticket ใกล้เกิน SLA
- Ticket แยกตาม status
- งานที่รอมอบหมาย
- งานของฉัน
- Recent activity

ยังไม่รวม:

- Custom dashboard builder
- Advanced chart/report
- PM/CM/BM, stock, procurement, BOQ, EIA, utility widgets

### 2.6 Ticket / Repair Request

รวมใน MVP:

- Create ticket
- Ticket list
- Ticket detail
- Edit ticket เฉพาะสถานะที่ยังอนุญาต
- Assign technician
- Reassign technician
- Update status
- Add comment/note
- Close/cancel ticket ตาม permission
- Filter/search/sort/pagination พื้นฐาน
- Project scope enforcement

MVP ticket statuses:

```text
New
Acknowledged
Assigned
In Progress
Waiting
Completed
Closed
Cancelled
Overdue
```

MVP priorities:

```text
Critical
High
Medium
Low
```

ยังไม่รวม:

- Full work order document
- Pause / Resume SLA exclusion
- Parts used / labor cost
- BOQ / procurement linkage
- Resident confirmation workflow
- Auto assignment

### 2.7 Attachment Upload

รวมใน MVP:

- Upload image
- Upload video
- Upload PDF/DOCX/XLSX เป็น attachment ทั่วไป
- Preview image
- Show generic preview/icon สำหรับ video/document
- Permission check ก่อน download
- File size/type validation

ยังไม่รวม:

- Video compression
- Video thumbnail generation
- Public vendor share link
- Bulk file migration

### 2.8 SLA Basic

รวมใน MVP:

- SLA due date จาก project/category/priority rule แบบง่าย
- SLA badge:
  - On Track
  - Due Soon
  - Breached
- Countdown ใน ticket detail/list
- Dashboard summary สำหรับใกล้เกิน SLA และเกิน SLA
- Critical SLA เลือก calendar mode ได้ตาม policy ที่ตั้งไว้

ยังไม่รวม:

- Pause/Resume exclusion
- Escalation automation
- Complex holiday exception per category
- SLA report เต็มรูปแบบ

### 2.9 Work Calendar Basic

รวมใน MVP:

- Project work calendar
- Working days
- Working hours
- Holiday list พื้นฐาน
- Calendar mode สำหรับ SLA:
  - business hours
  - 24/7

ยังไม่รวม:

- Technician schedule
- Shift planning
- Auto assignment ตาม availability

### 2.10 Audit Log Basic

รวมใน MVP:

- Login/logout
- User/role/requester policy changes
- Ticket create/update/status change/assign/close/cancel
- Attachment upload/download/delete
- SLA/calendar setting changes

ยังไม่รวม:

- Full audit UI ทุก module
- Advanced audit export

## 3. MVP Forms

ฟอร์มที่อยู่ใน MVP:

| Form | Purpose | Formal Document Export |
| --- | --- | --- |
| Login Form | เข้าระบบ | ไม่มี |
| User Form | เพิ่ม/แก้ไขผู้ใช้ | ไม่มี |
| Role Form | กำหนด role/permission พื้นฐาน | ไม่มี |
| Requester Policy Form | ตั้งค่า role ที่แจ้งซ่อมได้ | ไม่มี |
| Repair Request / Ticket Form | สร้างใบแจ้งซ่อม | ยังไม่ต้องสร้าง template จริงในรอบ scope |
| Ticket Assignment Form | มอบหมาย/เปลี่ยนผู้รับผิดชอบ | ไม่มี |
| Ticket Status Update Form | อัปเดตสถานะและ note | ไม่มี |
| Attachment Upload Form | แนบรูป/วิดีโอ/เอกสาร | ไม่มี |
| SLA Policy Basic Form | ตั้ง SLA rule พื้นฐาน | ไม่มี |
| Work Calendar Basic Form | ตั้งวัน/เวลาทำงานและวันหยุด | ไม่มี |

หมายเหตุ:

- MVP scope รอบนี้กำหนดว่าฟอร์มใดต้องอยู่ใน Phase 1
- Wireframe, required field รายละเอียด, `.docx`, `.xlsx` และ PDF layout จะทำในลำดับถัดไปตาม checklist
- `Repair Request / Ticket Form` เป็นเอกสารธุรกิจหลักของ MVP
- Full `Work Order Form` แบบมี checklist, parts, labor และ service completion export เลื่อนไป Phase 2/4

## 4. MVP Frontend Screens

หน้าจอที่ต้องมี:

- Login
- App Shell
- Dashboard basic
- Ticket List
- Create Ticket
- Ticket Detail
- Assignment basic
- Status Update
- Attachment upload/gallery
- User basic
- Role basic
- Requester Policy setting
- SLA setting basic
- Work Calendar setting basic

รายละเอียด wireframe, state, responsive behavior และ component variants อยู่ใน `MVP Wireframes and Form Detail.md`

MVP routes:

```text
/login
/dashboard
/tickets
/tickets/new
/tickets/:id
/settings/users
/settings/roles
/settings/requester-policies
/settings/sla
/settings/calendar
```

Modal/drawer ที่ไม่จำเป็นต้องเป็น route แยก:

- Assign technician
- Update status
- Upload attachment
- Advanced filter
- Confirm close/cancel

## 5. MVP Backend/API Boundary

API contract รอบถัดไปต้องครอบคลุม module เหล่านี้เท่านั้น:

- Auth
- Me/Profile
- Users
- Roles
- Projects
- Requester Policies
- Dashboard
- Tickets
- Ticket Assignments
- Ticket Status Updates
- Attachments
- SLA Policies Basic
- Work Calendars Basic
- Audit Logs Basic

รายละเอียด endpoint, DTO, response, error, permission และ project scope อยู่ใน `MVP API Contract.md`

ยังไม่ต้องทำ API contract สำหรับ:

- PM / CM / BM
- Defect & Warranty
- Equipment Lifecycle
- Stock
- Procurement
- BOQ
- Utility
- EIA
- Daily Log
- Report Builder
- Export Jobs ขั้นสูง
- Form Builder
- Document Templates

## 6. Out Of Scope For MVP

เลื่อนไป phase ถัดไป:

- Native mobile app
- LINE Messaging API integration
- Email automation
- Resident/Tenant self-login
- Vendor portal
- PM/CM/BM
- Equipment lifecycle
- Pause/Resume
- Stock/Inventory
- Procurement
- BOQ
- Utility billing
- EIA monitoring
- Daily Log
- Weekly/Monthly operation report
- DOCX/PDF/XLSX template จริง
- Advanced approval matrix UI
- Form builder
- ERP/accounting integration
- Materialized views
- PostgreSQL RLS

## 7. MVP Done Boundary

MVP ถือว่า scope พร้อมเข้าสู่ API contract เมื่อ:

- ทุกหน้าจอในหัวข้อ 4 มี route/screen owner ชัดเจน
- ทุกฟอร์มในหัวข้อ 3 มี required fields ในลำดับถัดไป
- ทุก module ในหัวข้อ 5 มี endpoint, DTO, response, error และ permission mapping
- UAT สามารถทดสอบ flow แจ้งซ่อมตั้งแต่ login ถึงปิด ticket ได้ครบ

Acceptance criteria, UAT checklist, fixture และ test scope อยู่ใน `MVP Acceptance Criteria and UAT Checklist.md`
