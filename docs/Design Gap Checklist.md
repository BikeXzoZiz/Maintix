# Design Gap Checklist

เอกสารนี้สรุปรายการออกแบบที่ยังต้องดำเนินการก่อนเริ่ม implement ระบบ Maintix จริง โดยอ้างอิงจากเอกสารปัจจุบันในโฟลเดอร์นี้:

- `implement.md`
- `Database Design.md`
- `Backend Architecture.md`
- `File Storage Design.md`
- `Frontend UX/UI Design.md`
- `Decision Log.md`
- `MVP Scope.md`
- `MVP API Contract.md`
- `MVP Wireframes and Form Detail.md`
- `MVP Acceptance Criteria and UAT Checklist.md`

เป้าหมายของเอกสารนี้คือใช้เป็น checklist สำหรับทยอยปิดช่องว่างของ requirement, design และ technical decision ให้พร้อมก่อนเริ่ม scaffold project และลงมือพัฒนา

## 1. ฟอร์มและเอกสารจริง

สถานะ: ออกแบบ form detail ของ MVP แล้ว แต่ยังไม่ได้สร้าง template จริง

รายการที่ต้องทำ:

- [x] ออกแบบ wireframe ของฟอร์มหลัก
- [x] กำหนด required fields รายฟอร์มอย่างละเอียด
- [x] ยืนยัน running number format ของเอกสารแต่ละประเภท
- [ ] สร้าง `.docx` template จริง
- [ ] สร้าง `.xlsx` import/export template จริง
- [x] ออกแบบ PDF layout
- [x] กำหนด approval matrix ต่อเอกสาร
- [x] กำหนด role ที่เห็น/แก้ไข/อนุมัติแต่ละฟอร์ม
- [x] กำหนดฟอร์มใดอยู่ใน MVP และฟอร์มใดอยู่ phase ถัดไป

เอกสารอ้างอิง:

- `implement.md` หัวข้อ `28.20 สถานะที่ยังต้องทำก่อน implement`
- `MVP Scope.md` หัวข้อ `3. MVP Forms`
- `MVP Wireframes and Form Detail.md`

## 2. Requirement เชิงนโยบายที่ต้องตัดสินใจ

สถานะ: ปิด decision รอบแรกแล้ว

รายการที่ต้องทำ:

- [x] ตัดสินใจว่า phase แรกเป็น multi-project ภายในบริษัทเดียว หรือ multi-tenant หลายบริษัท
- [x] ตัดสินใจว่าลูกบ้านและผู้เช่าจะ login เอง หรือให้แอดมินแจ้งแทนเป็นหลัก
- [x] ตัดสินใจว่า phase แรกใช้ responsive web หรือทำ mobile app จริง
- [x] ตัดสินใจช่องทาง LINE: LINE Notify, LINE Messaging API หรือยังไม่ทำใน MVP
- [x] ตัดสินใจว่า export ใช้ DOCX เป็นหลัก หรือยังต้องรองรับ DOC เดิม
- [x] ตัดสินใจว่า BOQ ผูกกับ procurement เต็มรูปแบบ หรือเป็นแค่ประเมิน/อนุมัติ
- [x] ตัดสินใจว่า stock ต้องรองรับ serial/lot ตั้งแต่แรกหรือภายหลัง
- [x] ตัดสินใจว่า utility meter ต้องคิดค่าใช้จ่าย/ออกบิล หรือบันทึกหน่วยใช้อย่างเดียว
- [x] ตัดสินใจว่า EIA ต้องมีรายงานตาม template หน่วยงานเฉพาะหรือไม่
- [x] ตัดสินใจ approval matrix ตามวงเงิน หมวดงาน โครงการ หรือผสมกัน
- [x] ตัดสินใจว่า SLA งาน Critical ต้องนับ 24/7 ทุกโครงการหรือเลือกได้
- [x] ตัดสินใจว่า Daily Log ต้องอนุมัติทุกครั้งหลังส่ง หรือส่งแล้วถือว่าปิดรอบ
- [x] ตัดสินใจว่า Procurement รวมจัดจ้างบริการ/ผู้รับเหมาตั้งแต่ phase แรกหรือไม่
- [x] ตัดสินใจว่า PO/GR ต้องเชื่อมบัญชีหรือ ERP ภายนอกหรือไม่
- [x] ตัดสินใจแหล่งข้อมูลอายุการใช้งานมาตรฐานของอุปกรณ์
- [x] ตัดสินใจสูตร Replacement Risk Score
- [x] ตัดสินใจว่า BM แยกจาก CM ในรายงานทุกหน้า หรือดูรวมได้
- [x] ตัดสินใจวิธีนับ downtime ของ BM

เอกสารอ้างอิง:

- `implement.md` หัวข้อ `30. Open Questions ก่อน Implement`
- `Decision Log.md` หัวข้อ `2026-06-13: Requirement Policy Decisions`

## 3. Backend Technical Decision

สถานะ: ปิด decision รอบแรกแล้ว

รายการที่ต้องทำ:

- [x] เลือก validation หลัก: `class-validator` หรือ `Zod`
- [x] เลือก refresh token strategy: เก็บ hash ใน DB หรือ stateless
- [x] เลือก soft delete strategy: Prisma middleware หรือ enforce ใน repository
- [x] ตัดสินใจว่าจะใช้ PostgreSQL Row Level Security ตั้งแต่แรกหรือไม่
- [x] เลือก storage production/on-premise: S3, MinIO หรือ local
- [x] ตัดสินใจว่า queue worker แยก process ตั้งแต่แรกหรือรวมใน API ก่อน
- [x] เลือก PDF engine: Playwright หรือ Puppeteer
- [x] ตัดสินใจว่าจะรองรับ `organizations` ตั้งแต่ schema แรกหรือไม่
- [x] ตัดสินใจว่าจะใช้ REST อย่างเดียว หรือเตรียม GraphQL ในอนาคต
- [x] ตัดสินใจว่าจะมี API versioning เช่น `/api/v1` ตั้งแต่แรกหรือไม่

เอกสารอ้างอิง:

- `Backend Architecture.md` หัวข้อ `28. Open Questions`
- `Decision Log.md` หัวข้อ `2026-06-13: Backend, Database และ File Storage Decisions`

## 4. API Contract รายละเอียด

สถานะ: ปิด MVP API contract รอบแรกแล้ว

รายการที่ต้องทำ:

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

เอกสารอ้างอิง:

- `Backend Architecture.md` หัวข้อ `7. API Design`
- `implement.md` หัวข้อ `27. API Overview`
- `MVP API Contract.md`

## 5. Database Decision

สถานะ: ปิด decision รอบแรกแล้ว

รายการที่ต้องทำ:

- [x] ตัดสินใจว่าจะใช้ UUID ทุกตาราง หรือใช้ bigint ใน log table ขนาดใหญ่บางตาราง
- [x] ตัดสินใจว่าจะเพิ่ม `organizations` ตั้งแต่แรก หรือใช้ `projects` ก่อน
- [x] ตัดสินใจว่าจะใช้ hard-coded form schema หรือเตรียม form builder
- [x] ตัดสินใจ enum strategy: PostgreSQL enum หรือ varchar/check constraint
- [x] ตัดสินใจ storage สำหรับ attachment video
- [x] ตัดสินใจว่าต้องเข้ารหัส sensitive field เพิ่มเติมหรือไม่
- [x] ตัดสินใจว่า audit log เก็บ before/after ทุก field หรือเฉพาะ field สำคัญ
- [x] ตัดสินใจว่า report query สด หรือใช้ materialized views ตั้งแต่แรก
- [x] ตัดสินใจว่า ERP/accounting integration อยู่ใน phase แรกหรือไม่
- [x] ตรวจสอบว่ามีข้อมูลเก่าต้อง migrate จาก Excel หรือระบบเดิมหรือไม่

เอกสารอ้างอิง:

- `Database Design.md` หัวข้อ `35. Open Questions`
- `Decision Log.md` หัวข้อ `2026-06-13: Backend, Database และ File Storage Decisions`

## 6. File Storage Policy

สถานะ: ปิด decision รอบแรกแล้ว

รายการที่ต้องทำ:

- [x] เลือก production storage: S3, MinIO หรือ local server storage
- [x] ตัดสินใจว่าจะจำกัด video duration หรือจำกัดเฉพาะ file size
- [x] ตัดสินใจว่าจะบีบอัด video ตั้งแต่ phase แรกหรือไม่
- [x] ตัดสินใจขอบเขต antivirus scan ใน local/on-premise/production
- [x] กำหนดอายุของ export files
- [x] กำหนดระยะเวลาเก็บรูป/วิดีโอใน ticket
- [x] ตัดสินใจว่าไฟล์ procurement/invoice ต้อง audit download ทุกครั้งหรือไม่
- [x] ตัดสินใจว่าจะรองรับ public share link ให้ vendor หรือไม่
- [x] ตัดสินใจว่าจะเข้ารหัสไฟล์ระดับ application เพิ่มเติมหรือใช้ storage encryption
- [x] ตรวจสอบว่าต้อง migrate ไฟล์จากระบบเดิมหรือไม่

เอกสารอ้างอิง:

- `File Storage Design.md` หัวข้อ `24. Open Questions`
- `Decision Log.md` หัวข้อ `2026-06-13: Backend, Database และ File Storage Decisions`

## 7. Frontend Wireframe และ Screen Detail

สถานะ: ออกแบบ MVP wireframe และ screen detail รอบแรกแล้ว

รายการที่ต้องทำ:

- [x] ออกแบบ wireframe หน้า Login
- [x] ออกแบบ wireframe App Shell
- [x] ออกแบบ wireframe Dashboard basic
- [x] ออกแบบ wireframe Ticket List
- [x] ออกแบบ wireframe Create Ticket
- [x] ออกแบบ wireframe Ticket Detail
- [x] ออกแบบ wireframe Assignment basic
- [x] ออกแบบ wireframe Status Update
- [x] ออกแบบ wireframe User/Role basic
- [x] ออกแบบ state รายหน้า: empty/loading/error/permission denied
- [x] กำหนด responsive behavior รายหน้าจอหลัก
- [x] กำหนด component variants สำหรับ status, priority, SLA และ action buttons

เอกสารอ้างอิง:

- `Frontend UX/UI Design.md` หัวข้อ `14. Frontend Routes`
- `Frontend UX/UI Design.md` หัวข้อ `15. MVP Frontend Scope`
- `MVP Scope.md` หัวข้อ `4. MVP Frontend Screens`
- `MVP Wireframes and Form Detail.md`

## 8. Advanced Modules ที่ยังต้องลงรายละเอียด

สถานะ: อยู่ใน roadmap/requirement แต่ยังไม่ครบระดับ implement detail

รายการที่ต้องทำ:

- [ ] Automation: PM auto generate
- [ ] Automation: CM auto จาก PM failed
- [ ] Automation: CM auto จาก Daily Log failed
- [ ] Automation: breakdown alert/escalation
- [ ] Technician auto assignment rule
- [ ] Lifecycle risk recalculation rule
- [ ] Stock transaction rule
- [ ] Procurement workflow detail
- [ ] BOQ approval detail
- [ ] Report builder/report schedule detail
- [ ] Utility alert rule
- [ ] EIA corrective action workflow
- [ ] Email/LINE automation detail

เอกสารอ้างอิง:

- `implement.md` หัวข้อ `29. Roadmap`

## 9. Production / Operation Design

สถานะ: ถูกวางไว้ใน Phase 6 แต่ยังไม่มีรายละเอียดเชิงปฏิบัติ

รายการที่ต้องทำ:

- [ ] ออกแบบ database backup policy
- [ ] ออกแบบ file storage backup policy
- [ ] ออกแบบ restore procedure
- [ ] ออกแบบ logging structure
- [ ] เลือก error monitoring tool/process
- [ ] กำหนด security hardening checklist
- [ ] กำหนด performance baseline
- [ ] กำหนด audit log coverage ที่ต้องครบ
- [ ] กำหนด multi-project/multi-tenant hardening checklist
- [ ] กำหนด production deployment topology
- [ ] กำหนด monitoring/alerting สำหรับ queue, database, storage และ API

เอกสารอ้างอิง:

- `implement.md` หัวข้อ `Phase 6: Production Ready`
- `Backend Architecture.md` หัวข้อ `23. Deployment`
- `Backend Architecture.md` หัวข้อ `24. Security`
- `Backend Architecture.md` หัวข้อ `25. Performance`

## 10. Testing / UAT / Acceptance Criteria

สถานะ: ปิด acceptance criteria และ UAT checklist ของ MVP รอบแรกแล้ว

รายการที่ต้องทำ:

- [x] กำหนด acceptance criteria ของ MVP
- [x] เขียน UAT checklist สำหรับ Login/Logout
- [x] เขียน UAT checklist สำหรับ User/Role
- [x] เขียน UAT checklist สำหรับ Requester Policy
- [x] เขียน UAT checklist สำหรับ Ticket Create/List/Detail
- [x] เขียน UAT checklist สำหรับ Assignment
- [x] เขียน UAT checklist สำหรับ Status Update
- [x] เขียน UAT checklist สำหรับ Attachment Upload/Download
- [x] เขียน UAT checklist สำหรับ SLA Basic
- [x] เขียน UAT checklist สำหรับ Work Calendar Basic
- [x] กำหนด fixture/sample data สำหรับทดสอบ
- [x] กำหนด unit/integration/e2e test scope ราย module

เอกสารอ้างอิง:

- `Backend Architecture.md` หัวข้อ `20. Testing Strategy`
- `implement.md` หัวข้อ `Phase 1: MVP`
- `MVP Acceptance Criteria and UAT Checklist.md`

## Development Environment

สถานะ: ตัดสินใจใช้ Podman สำหรับ development แล้ว

แนวทาง:

- ใช้ Podman เป็น container runtime หลักสำหรับ local development
- ใช้ `podman compose` หรือ `podman-compose` กับไฟล์ `compose.yml`
- ออกแบบ compose service ให้รองรับ PostgreSQL, Redis, API, Worker และ Web ตาม Phase 1
- หลีกเลี่ยง dependency ที่ผูกกับ Docker Desktop โดยตรง
- Container image และ compose file ควรเขียนให้ compatible กับ OCI/Docker image ทั่วไป เพื่อให้ deploy production ด้วย Docker/Podman/CI ได้ในอนาคต

เอกสาร/ไฟล์ที่เกี่ยวข้อง:

- `compose.yml`
- `.env.example`
- `package.json`
- `Backend Architecture.md` หัวข้อ `23. Deployment`

## Recommended Order

ลำดับที่แนะนำให้ทำก่อนเริ่มเขียน code:

1. [x] ปิด requirement เชิงนโยบายในหัวข้อ 2
2. [x] ปิด backend/database/file storage technical decision ในหัวข้อ 3, 5, 6
3. [x] กำหนด MVP scope ให้ชัดจากหัวข้อ 1 และ 7
4. [x] ทำ API contract ของ MVP ในหัวข้อ 4
5. [x] ทำ wireframe และ form detail ของ MVP ในหัวข้อ 1 และ 7
6. [x] ทำ acceptance criteria และ UAT checklist ในหัวข้อ 10
7. [x] เริ่ม scaffold project และ implement Phase 1

## Current Overall Status

- [x] Requirement overview
- [x] Database design draft
- [x] Backend architecture draft
- [x] File storage design draft
- [x] Frontend UX/UI guideline draft
- [x] Decision log
- [x] MVP scope
- [x] MVP API contract
- [x] MVP wireframe
- [x] Development environment: Podman
- [ ] Form/document templates
- [x] Permission matrix รายฟอร์มและราย endpoint
- [x] Testing/UAT checklist
- [x] Source code implementation
