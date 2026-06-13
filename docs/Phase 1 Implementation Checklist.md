# Phase 1 Implementation Checklist

เอกสารนี้ใช้เป็น checklist สำหรับดำเนินงาน Phase 1 MVP ทีละส่วน หลังจาก scaffold backend/frontend แล้ว

เป้าหมาย Phase 1:

```text
Login -> Create Ticket -> Assign -> Update Status -> Upload/Download Attachment -> Track SLA -> Close Ticket
```

## 0. Project Scaffold และ Runtime

- [x] สร้างโครงสร้าง `backend/` สำหรับ NestJS + Prisma
- [x] สร้างโครงสร้าง `frontend/` สำหรับ Vite React
- [x] เตรียม `compose.yml` สำหรับ PostgreSQL, Redis, MinIO, API, Worker และ Web
- [x] เตรียม `.env.example` และ `.env` สำหรับ local development
- [ ] ยืนยันว่าเครื่อง dev มี `podman` หรือ `podman-compose`
- [ ] ยืนยันว่า container API/Web รัน `npm install` ได้
- [ ] ยืนยันว่า `podman compose up -d postgres redis minio minio-init` สำเร็จ
- [ ] ยืนยันว่า `podman compose --profile app up -d` สำเร็จ

ผลลัพธ์ที่ต้องได้:

- [ ] Web เปิดได้ที่ `http://localhost:5173`
- [ ] API เปิดได้ที่ `http://localhost:3000/api/v1`
- [ ] Swagger เปิดได้ที่ `http://localhost:3000/api/docs`
- [ ] MinIO Console เปิดได้ที่ `http://localhost:9001`

## 1. Backend Foundation

- [x] ตั้งค่า NestJS app และ global prefix `/api/v1`
- [x] ตั้งค่า Swagger/OpenAPI
- [x] ตั้งค่า validation pipe
- [x] ตั้งค่า error response format กลาง
- [x] ตั้งค่า Prisma module/service
- [x] สร้าง Prisma schema สำหรับ Phase 1 core tables
- [x] สร้าง seed data สำหรับ UAT
- [ ] รัน `npm run prisma:generate`
- [ ] รัน `npm run prisma:push`
- [ ] รัน `npm run prisma:seed`
- [ ] รัน `npm run build`
- [ ] รัน `npm run test`

หมายเหตุ:

- ถ้าจะใช้ migration จริงแทน `db push` ให้สร้าง migration ด้วย `npm run prisma:migrate -- --name init`

## 2. Auth และ Session

- [x] Implement `POST /auth/login`
- [x] Implement `POST /auth/refresh`
- [x] Implement `POST /auth/logout`
- [x] Implement `GET /me`
- [x] ใช้ password hash
- [x] ใช้ refresh token hash ใน DB
- [x] ใช้ JWT auth guard
- [ ] ทดสอบ login ด้วย `superadmin / ChangeMe123!`
- [ ] ทดสอบ login password ผิด
- [ ] ทดสอบ logout แล้ว refresh token ถูก revoke
- [ ] ทดสอบ protected route โดยไม่มี token

## 3. RBAC, Project Scope และ User Management

- [x] Seed permission catalog
- [x] Seed role defaults
- [x] Implement permission guard
- [x] Implement project list/switcher API
- [x] Implement user list
- [x] Implement create user
- [x] Implement update/deactivate/reset password พื้นฐาน
- [x] Implement role list
- [x] Implement permission list
- [ ] ทดสอบ Project Admin เห็นเฉพาะ project ตัวเอง
- [ ] ทดสอบ Employee เห็นเฉพาะข้อมูลที่ scope อนุญาต
- [ ] ทดสอบ Technician เห็นงาน assigned
- [ ] เพิ่ม automated test สำหรับ permission guard
- [ ] เพิ่ม automated test สำหรับ project scope

## 4. Requester Policy

- [x] Implement `GET /projects/:projectId/requester-policies`
- [x] Implement `PUT /projects/:projectId/requester-policies`
- [x] Seed default policy ของ PRJ001 และ PRJ002
- [x] API create ticket ตรวจ requester policy
- [ ] UI ซ่อน/แสดงปุ่ม Create Ticket ตาม policy จริงต่อ project
- [ ] ทดสอบ Employee สร้าง ticket ได้ใน PRJ001
- [ ] ทดสอบ Employee สร้าง ticket ไม่ได้ใน PRJ002
- [ ] ทดสอบเปลี่ยน policy ใน project หนึ่งไม่กระทบอีก project

## 5. Ticket Core Flow

- [x] Implement ticket list พร้อม pagination/filter/search/sort พื้นฐาน
- [x] Implement create ticket
- [x] Implement ticket detail
- [x] Implement assign/reassign technician
- [x] Implement update status
- [x] Implement close ticket
- [x] Implement cancel ticket
- [x] Implement comment/timeline พื้นฐาน
- [x] Implement ticket number format `TICKET-{PROJECT_CODE}-{YYYY}-{000001}`
- [x] Implement status transition rule พื้นฐาน
- [ ] ทดสอบ create ticket ด้วย required fields ครบ
- [ ] ทดสอบ create ticket โดยไม่มี description
- [ ] ทดสอบ create ticket โดยไม่มี location
- [ ] ทดสอบ assign ให้ technician ใน project เดียวกัน
- [ ] ทดสอบ assign ให้ user นอก project แล้วต้อง error
- [ ] ทดสอบ status transition ที่ถูกต้อง
- [ ] ทดสอบ status transition ข้าม rule แล้วต้อง error
- [ ] ทดสอบ closed/cancelled ticket เป็น read-only

## 6. Attachment Upload / Download

- [x] Implement upload endpoint
- [x] Implement attachment list
- [x] Implement download URL endpoint
- [x] Implement raw file endpoint แบบตรวจ permission
- [x] Implement soft delete attachment
- [x] Validate MIME type พื้นฐาน
- [x] จำกัด file size ใน multer
- [ ] ทดสอบ upload JPEG/PNG/WebP
- [ ] ทดสอบ upload MP4/MOV/WebM
- [ ] ทดสอบ upload PDF/DOCX/XLSX
- [ ] ทดสอบ MIME type ที่ไม่รองรับ
- [ ] ทดสอบ file size เกิน limit
- [ ] ทดสอบ download attachment นอก project scope
- [ ] พิจารณาเปลี่ยนจาก local disk เป็น MinIO/S3 service abstraction

## 7. SLA และ Work Calendar

- [x] Implement SLA policy list/upsert
- [x] Implement work calendar get/update
- [x] Seed SLA policy default
- [x] Seed work calendar default
- [x] Create ticket คำนวณ `slaDueAt` แบบ basic
- [x] แสดง `slaStatus` แบบ on track / due soon / breached
- [ ] คำนวณ SLA business hours ตาม work calendar จริง
- [ ] คำนวณ SLA ข้าม holiday
- [ ] ทดสอบ critical rule แบบ `24_7`
- [ ] ทดสอบ dashboard count due soon/breached
- [ ] เพิ่ม automated test สำหรับ SLA calculation

## 8. Dashboard Basic

- [x] Implement dashboard summary API
- [x] Implement tickets by status API
- [x] Implement my work API
- [x] Implement recent activity API
- [x] Frontend แสดง KPI cards
- [x] Frontend แสดง open tickets
- [x] Frontend แสดง recent activity
- [ ] KPI card click ไป ticket list พร้อม filter
- [ ] Dashboard ปรับตาม role เช่น Technician เห็น My Work เด่นกว่า
- [ ] ทดสอบ project switcher แล้ว KPI เปลี่ยนตาม project

## 9. Frontend MVP Screens

- [x] Login screen
- [x] App shell พร้อม sidebar/topbar/project switcher
- [x] Dashboard basic
- [x] Ticket list
- [x] Create ticket
- [x] Ticket detail
- [x] Assignment action
- [x] Status update action
- [x] Attachment upload/download action
- [x] User basic
- [x] Role basic
- [x] Requester policy setting
- [x] SLA setting basic
- [x] Work calendar setting basic
- [ ] Loading state ทุกหน้าหลัก
- [ ] Empty state ทุกหน้าหลัก
- [ ] Error state ทุกหน้าหลัก
- [ ] Permission denied state
- [ ] ปรับ mobile layout ของ Create Ticket ให้เป็น step form
- [ ] ปรับ mobile action bar ใน Ticket Detail
- [ ] เพิ่ม confirmation dialog สำหรับ close/cancel/delete/deactivate

## 10. API Contract Alignment

- [ ] ตรวจ endpoint ทั้งหมดกับ `MVP API Contract.md`
- [ ] ตรวจ DTO required fields กับ contract
- [ ] ตรวจ response wrapper `{ data }`
- [ ] ตรวจ list response `{ data, meta }`
- [ ] ตรวจ standard error format
- [ ] ตรวจ validation message pattern
- [ ] ตรวจ Swagger `/api/docs`
- [ ] ตรวจ OpenAPI JSON `/api/docs-json`

## 11. Automated Tests

- [ ] Backend unit test: auth service
- [ ] Backend unit test: permission guard
- [ ] Backend unit test: ticket status transition
- [ ] Backend unit test: requester policy
- [ ] Backend unit test: SLA calculation
- [ ] Backend integration test: login -> create ticket
- [ ] Backend integration test: assign -> update status -> close
- [ ] Backend integration test: attachment upload/download
- [ ] Frontend smoke test: login screen render
- [ ] Frontend smoke test: dashboard render
- [ ] Frontend smoke test: ticket list render

## 12. UAT Checklist Mapping

- [ ] UAT-AUTH: Login / Logout
- [ ] UAT-USER: User / Role
- [ ] UAT-POL: Requester Policy
- [ ] UAT-TKT: Ticket Create / List / Detail
- [ ] UAT-ASG: Assignment
- [ ] UAT-STS: Status Update
- [ ] UAT-ATT: Attachment Upload / Download
- [ ] UAT-SLA: SLA Basic
- [ ] UAT-CAL: Work Calendar Basic
- [ ] UAT-DSH: Dashboard Basic

## 13. Hardening ก่อนปิด Phase 1

- [ ] เปลี่ยน default secret ใน `.env`
- [ ] ตรวจ CORS สำหรับ local/proxy
- [ ] ตรวจ upload directory และ retention policy
- [ ] ตรวจ audit log coverage ของ action สำคัญ
- [ ] ตรวจ API ไม่ leak stack trace
- [ ] ตรวจ role/permission UI ไม่เปิด action ที่ API ไม่อนุญาต
- [ ] ตรวจ cross-project access ทุก endpoint
- [ ] ตรวจ README รันตามได้ตั้งแต่เครื่องเปล่า
- [ ] สรุป known gaps สำหรับ Phase 2

## Suggested Work Order

1. ปิด runtime ให้รันได้จริงด้วย Podman
2. ปิด backend build/type/test พื้นฐาน
3. ปิด auth และ seed login
4. ปิด ticket core flow
5. ปิด attachment flow
6. ปิด SLA/calendar calculation
7. ปิด frontend state และ responsive behavior
8. ไล่ UAT ตาม `MVP Acceptance Criteria and UAT Checklist.md`
