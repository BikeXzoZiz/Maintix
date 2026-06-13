# Maintix Decision Log

เอกสารนี้ใช้บันทึก decision ที่ปิดแล้วก่อนเริ่ม implement เพื่อให้ requirement, architecture, database, storage, API และ UAT อ้างอิงชุดคำตอบเดียวกัน

## 2026-06-13: Requirement Policy Decisions

ขอบเขต: ปิด open questions เชิงนโยบายตาม `Design Gap Checklist.md` หัวข้อ 2 และ `implement.md` หัวข้อ 30 ข้อ 2-19

### D001 Multi-Project vs Multi-Tenant

Decision: Phase แรกใช้ multi-project ภายในบริษัท/องค์กรเดียว

เหตุผล:

- ลดความซับซ้อนด้าน tenant isolation, billing, branding และ security hardening
- ยังรองรับผู้ใช้ที่ดูแลหลายโครงการได้ตั้งแต่ MVP
- เปิดทางเพิ่ม multi-tenant หลายบริษัทในอนาคต โดยไม่ต้องเปิดใช้งานใน phase แรก

ผลต่อระบบ:

- ทุกข้อมูลหลักต้องมี `project_id`
- สิทธิ์ผู้ใช้ต้อง scope ตาม project
- `organization_id` เป็น technical decision แยกใน backend/database decision รอบถัดไป

### D002 Resident / Tenant Login

Decision: Phase แรกให้แอดมินอาคาร/นิติ/พนักงานแจ้งแทนเป็นหลัก และปิด resident/tenant self-login เป็นค่าเริ่มต้น

เหตุผล:

- ลดภาระ user onboarding และ support ใน MVP
- สอดคล้องกับ Requester Policy ที่กำหนดให้ลูกบ้านและผู้เช่าปิดสิทธิ์แจ้งซ่อมโดย default
- ยังสามารถเปิด resident/tenant login รายโครงการใน phase ถัดไปได้

ผลต่อระบบ:

- MVP ต้องมี requester policy
- Ticket ต้องเก็บข้อมูลผู้แจ้งจริงได้ แม้ผู้สร้าง ticket เป็นแอดมิน
- UI สำหรับ Resident/Tenant เป็น phase ถัดไป เว้นแต่โครงการเปิดใช้

### D003 Mobile Strategy

Decision: Phase แรกใช้ responsive web เท่านั้น ยังไม่ทำ native mobile app

เหตุผล:

- ลดเวลา build, release และ maintenance
- ครอบคลุมงานภาคสนาม เช่น แจ้งซ่อม อัปเดตสถานะ Daily Log และอัปโหลดรูป/วิดีโอ
- Native app จะพิจารณาเมื่อมี requirement เรื่อง push notification, offline mode หรือ device integration ชัดเจน

ผลต่อระบบ:

- หน้าหลักของ technician/requester ต้องใช้งานบน mobile browser ได้ดี
- File upload ต้องรองรับกล้องมือถือ
- UI ต้องมี responsive behavior ใน MVP wireframe

### D004 LINE Channel

Decision: ยังไม่ทำ LINE integration ใน MVP; ถ้าทำภายหลังให้ใช้ LINE Messaging API

เหตุผล:

- MVP ควรเริ่มจาก in-app notification/email/basic notification ก่อน
- LINE Notify สิ้นสุดบริการแล้วตั้งแต่ 2025-03-31 ตามประกาศ LINE Developers จึงไม่ควรออกแบบบน LINE Notify
- Messaging API เหมาะกว่าเมื่อมี requirement เรื่อง LINE OA, group/user ID และค่าใช้จ่ายการส่งข้อความชัดเจน

ผลต่อระบบ:

- Phase แรกไม่ต้องมี LINE token ใน required config
- Notification architecture ควรเตรียม provider interface ไว้โดยยังไม่เปิด LINE provider
- Phase ที่เพิ่ม LINE ต้องมี setting สำหรับ LINE Official Account และ recipient mapping

อ้างอิง:

- LINE Developers: LINE Notify service has been terminated as of March 31, 2025: https://developers.line.biz/en/news/tags/end-of-life/1/

### D005 Export DOC/DOCX

Decision: ใช้ DOCX เป็นหลัก ไม่รองรับ DOC เดิมใน MVP

เหตุผล:

- DOCX มี library และ template tooling ที่เหมาะกับระบบใหม่มากกว่า
- ลดภาระ compatibility และ conversion
- DOC เดิมให้รองรับผ่าน manual migration หรือแปลงเป็น DOCX ก่อนนำเข้า

ผลต่อระบบ:

- Template จริงต้องเป็น `.docx`
- Export format หลักคือ PDF, DOCX, XLSX, CSV ตามประเภทเอกสาร
- ไม่ต้องสร้าง DOC writer ใน MVP

### D006 BOQ Scope

Decision: Phase แรกของ BOQ ให้เป็นการประเมิน/อนุมัติ ไม่ผูก procurement เต็มรูปแบบทันที

เหตุผล:

- BOQ และ procurement มี workflow ซับซ้อนคนละชุด
- ลด coupling ในช่วงเริ่มระบบ
- ยังเก็บ reference เพื่อ convert เป็น PR/PO ใน phase ถัดไปได้

ผลต่อระบบ:

- BOQ ต้องมี approval flow และ export
- BOQ line item ต้องรองรับวัสดุ ค่าแรง vendor และหมายเหตุ
- Procurement integration เป็น Phase 4

### D007 Stock Serial/Lot

Decision: Stock ไม่บังคับ serial/lot ใน MVP; เตรียมเพิ่มภายหลังเฉพาะ item ที่ต้อง tracking

เหตุผล:

- งานซ่อมทั่วไปจำนวนมากใช้ stock แบบนับจำนวน
- Serial/lot ทำให้รับเข้า เบิก คืน และ audit ซับซ้อนขึ้น
- อุปกรณ์ critical หรือสินค้าที่มี warranty สามารถเพิ่ม tracking ใน phase ถัดไป

ผลต่อระบบ:

- MVP stock ใช้ item + warehouse + quantity
- Schema ควรไม่ปิดทางเพิ่ม serial/lot transaction
- UI phase แรกไม่ต้องบังคับ serial/lot field

### D008 Utility Meter Scope

Decision: Phase แรกบันทึกหน่วยใช้และ alert เท่านั้น ยังไม่ออกบิล

เหตุผล:

- Billing ต้องมี tariff, ภาษี, รอบบิล, adjustment และ accounting policy ที่ต้องยืนยันเพิ่ม
- การบันทึกหน่วยและตรวจ anomaly ให้คุณค่ากับงาน operation ได้ก่อน
- เปิดทางเพิ่ม utility billing ใน phase ถัดไป

ผลต่อระบบ:

- MVP/phase แรกของ Utility ไม่ต้องมี invoice/payment
- ต้องเก็บ meter, reading, usage และ alert threshold
- Billing table เป็น future-ready แต่ไม่ต้องเปิด workflow

### D009 EIA Report Template

Decision: MVP/phase แรกใช้ template กลางของระบบก่อน และรองรับ custom template รายโครงการภายหลัง

เหตุผล:

- ยังไม่มีหน่วยงานหรือแบบฟอร์มเฉพาะที่ยืนยันแล้ว
- ลด risk จากการออกแบบตาม template ที่ยังไม่แน่นอน
- EIA ต้องยืดหยุ่นเพราะแต่ละโครงการมีเงื่อนไขไม่เหมือนกัน

ผลต่อระบบ:

- EIA ต้องเก็บ condition, monitoring result, evidence และ corrective action
- Export ใช้ PDF/XLSX/DOCX template กลางก่อน
- Custom template เป็น phase ถัดไปเมื่อได้รับตัวอย่างจริง

### D010 Approval Matrix

Decision: ใช้ approval matrix แบบผสม project + document type + amount band + role

เหตุผล:

- แต่ละโครงการอาจมีอำนาจอนุมัติไม่เหมือนกัน
- เอกสารบางประเภทไม่ขึ้นกับวงเงิน เช่น Daily Log หรือ EIA
- รองรับ procurement/BOQ ที่ต้องใช้วงเงินใน phase ถัดไป

ผลต่อระบบ:

- Approval rule ต้องกำหนดตาม project และ document type
- Amount band เป็น optional ตามประเภทเอกสาร
- MVP ใช้ rule ง่ายก่อน เช่น manager/project admin approve

### D011 Critical SLA

Decision: Critical SLA ให้เลือกได้รายโครงการ/หมวดงาน ไม่บังคับ 24/7 ทุกโครงการ

เหตุผล:

- อาคารแต่ละประเภทมีเวลาทำงานและบริการฉุกเฉินต่างกัน
- งาน critical บางหมวด เช่น FA, lift, pump ควรเปิด 24/7 ได้
- ลด false breach สำหรับโครงการที่ยังไม่มีทีม 24/7

ผลต่อระบบ:

- SLA policy ต้องรองรับ calendar mode ต่อ project/category/priority
- Critical default สามารถตั้งเป็น 24/7 เฉพาะหมวดที่กำหนด
- Dashboard ต้องแสดง SLA ตาม policy ที่ใช้จริง

### D012 Daily Log Approval

Decision: Daily Log ส่งแล้วถือว่าปิดรอบเป็นค่าเริ่มต้น และใช้ approval เฉพาะ template/โครงการที่กำหนด

เหตุผล:

- ลดภาระ supervisor ในงานประจำวัน
- รายการที่ผิดปกติควรถูก flag/convert เป็น issue มากกว่ารอ approve ทุกใบ
- ยังรองรับ approval สำหรับ log สำคัญ เช่น security, EIA หรือ critical equipment

ผลต่อระบบ:

- Daily Log มี status submitted/flagged/approved ได้
- ค่า default ไม่บังคับ approve
- Template สามารถตั้ง `requires_approval` ได้

### D013 Procurement Scope

Decision: Phase แรกของ procurement ให้รองรับทั้งจัดซื้อสินค้าและจัดจ้างบริการ/ผู้รับเหมาในข้อมูลกลาง แต่เปิด workflow แบบ basic ก่อน

เหตุผล:

- งานซ่อมอาคารมักมีทั้งอะไหล่และบริการผู้รับเหมา
- ถ้าออกแบบเฉพาะสินค้า จะขยาย service procurement ยากภายหลัง
- Workflow เต็มรูปแบบยังอยู่ Phase 4

ผลต่อระบบ:

- PR/PO line item ต้องมี type: item/service
- Vendor/supplier ใช้ master เดียวกันได้
- MVP ไม่ต้องเปิด procurement workflow หากยังไม่ถึง phase

### D014 ERP / Accounting Integration

Decision: ไม่เชื่อม ERP/accounting ใน MVP

เหตุผล:

- ต้องรู้ระบบปลายทาง รูปแบบเอกสาร chart of accounts และ approval policy เพิ่มเติม
- ลด dependency ภายนอกก่อนระบบหลักเสถียร
- สามารถ export XLSX/CSV เป็น bridge ชั่วคราว

ผลต่อระบบ:

- PO/GR เก็บ reference สำหรับ external document ได้
- เตรียม export/import format แต่ไม่ทำ real-time integration
- Integration เป็น future module

### D015 Equipment Life Standard

Decision: ใช้ค่ากลางของระบบเป็น default และให้องค์กร/โครงการ override ได้

เหตุผล:

- เริ่มวิเคราะห์ lifecycle ได้แม้ยังไม่มี policy เฉพาะ
- อาคารและอุปกรณ์แต่ละประเภทมีสภาพใช้งานต่างกัน
- ลดภาระ setup แต่ยังยืดหยุ่น

ผลต่อระบบ:

- Equipment type ต้องมี default useful life
- Project/org setting สามารถ override useful life ได้
- Import equipment ต้องรองรับอายุใช้งานจริง/วันที่ติดตั้ง

### D016 Replacement Risk Score

Decision: เริ่มด้วยสูตร scoring หลายปัจจัยแบบ simple weighted score

เหตุผล:

- ดีกว่าสูตรอายุอย่างเดียว เพราะงานซ่อมจริงขึ้นกับ downtime, failure count และ cost
- ยังอธิบายให้ผู้ใช้เข้าใจได้ง่าย
- ไม่ซับซ้อนถึงระดับ predictive model ใน MVP/phase แรก

ผลต่อระบบ:

- ปัจจัยเริ่มต้น: age ratio, failure frequency, downtime, repair cost, criticality, warranty status
- Weight ต้อง config ได้ในอนาคต
- รายงานต้องแสดงเหตุผลที่ได้ risk score

### D017 BM Reporting

Decision: BM ต้องแยกจาก CM ในรายงานหลัก และมีตัวเลือกดูรวมเป็น corrective/breakdown overview

เหตุผล:

- BM มี downtime, restore time และ root cause ที่ต้องวัดแยก
- ผู้บริหารอาจต้องดูภาพรวมงานซ่อมทั้งหมดพร้อมกัน
- รักษาความถูกต้องเชิง operation โดยไม่เสียความยืดหยุ่นด้านรายงาน

ผลต่อระบบ:

- Work order type ต้องแยก PM/CM/BM
- Report filter ต้องเลือก type ได้
- KPI ของ BM เช่น MTTR/MTBF/downtime ต้องแยกจาก CM

### D018 BM Downtime

Decision: Downtime ของ BM นับแบบ calendar time 24/7 เป็นค่าหลัก และเก็บ SLA time ตาม policy แยกต่างหาก

เหตุผล:

- Downtime คือเวลาที่อุปกรณ์/บริการหยุดจริง ไม่ควรถูกลดด้วยเวลาทำงาน
- SLA อาจหยุดหรือยกเว้นตาม policy ได้
- ทำให้รายงาน reliability และ service impact ถูกต้องกว่า

ผลต่อระบบ:

- BM ต้องมี `breakdown_at`, `restored_at`, `downtime_minutes`
- SLA exclusion/pause ต้องไม่ลบ downtime จริง
- Report ต้องแยก actual downtime กับ SLA counted time

## Follow-Up Decisions

รายการต่อไปตาม Recommended Order:

1. [x] ปิด backend/database/file storage technical decision
2. [x] กำหนด MVP scope จากฟอร์มและ frontend wireframe
3. [x] ทำ API contract ของ MVP
4. [x] ทำ wireframe และ form detail ของ MVP
5. [x] ทำ acceptance criteria และ UAT checklist ของ MVP

## 2026-06-13: Backend, Database และ File Storage Decisions

ขอบเขต: ปิด technical decisions ตาม `Design Gap Checklist.md` หัวข้อ 3, 5 และ 6 รวมถึง `implement.md` หัวข้อ 30 ข้อ 1

### D019 Backend Stack

Decision: ใช้ NestJS + Prisma + PostgreSQL เป็น stack หลัก

เหตุผล:

- `Backend Architecture.md` วาง stack นี้เป็น architecture หลักแล้ว
- เหมาะกับ modular monolith, REST API, RBAC, queue, export job และ TypeScript end-to-end
- ลดจำนวนตัวเลือกก่อน scaffold project

ผลต่อระบบ:

- Backend ใช้ Node.js LTS, NestJS, TypeScript, Prisma, PostgreSQL
- Test ใช้ Jest + Supertest
- API docs ใช้ OpenAPI/Swagger

### D020 Validation

Decision: ใช้ `class-validator` + `class-transformer` เป็น validation หลักของ NestJS DTO

เหตุผล:

- เข้ากับ NestJS pipe และ DTO pattern โดยตรง
- อ่านง่ายสำหรับทีมที่ต้องดู request/response contract
- Zod ยังใช้ได้ในอนาคตสำหรับ shared schema เฉพาะจุด แต่ไม่ใช่ default ใน MVP

ผลต่อระบบ:

- ทุก endpoint ต้องมี DTO
- Global validation pipe เปิด whitelist/forbid non-whitelisted
- Validation message ใช้ pattern มาตรฐานใน API contract

### D021 Refresh Token

Decision: เก็บ refresh token hash ใน DB

เหตุผล:

- รองรับ logout, revoke session และ rotate token ได้
- เหมาะกับระบบ operation ที่ต้องปิดบัญชีผู้ใช้ทันทีเมื่อเปลี่ยน role หรือพ้นสภาพ
- ปลอดภัยกว่า stateless refresh token เมื่อ token รั่ว

ผลต่อระบบ:

- ต้องมี session/refresh token table
- เก็บ hash ไม่เก็บ token ตรง
- Rotation ต้อง invalidate token เดิม

### D022 Soft Delete

Decision: Enforce soft delete ใน repository/service layer ไม่ใช้ Prisma middleware เป็นกลไกหลัก

เหตุผล:

- เห็น behavior ชัดใน code path ของแต่ละ module
- ลด risk query พิเศษถูก middleware เปลี่ยน behavior แบบไม่ชัดเจน
- ง่ายต่อการทำ audit และ permission rule ราย module

ผลต่อระบบ:

- Entity ที่ลบแบบ soft delete ต้องมี `deleted_at` และ `deleted_by`
- Repository/service ต้องมี default scope ไม่คืนข้อมูลที่ถูกลบ
- Hard delete จำกัดเฉพาะ cleanup/system task ที่อนุญาต

### D023 PostgreSQL Row Level Security

Decision: ยังไม่ใช้ PostgreSQL RLS ใน MVP; enforce project scope ที่ application layer ก่อน

เหตุผล:

- MVP ต้องการความเร็วในการพัฒนาและ debug
- RLS เพิ่มความซับซ้อนของ migration, seed, background jobs และ reporting
- ยังสามารถเพิ่ม RLS เป็น production hardening ภายหลังได้

ผลต่อระบบ:

- ทุก API ต้องตรวจ project membership/scope ใน guard/service
- Integration test ต้องครอบคลุม cross-project access
- RLS อยู่ใน hardening checklist phase production

### D024 Storage Backend

Decision: ใช้ storage abstraction แบบ S3-compatible; production self-host/on-premise ใช้ MinIO เป็น default, cloud ใช้ S3-compatible provider ได้, local dev ใช้ local storage ได้

เหตุผล:

- Maintix ต้องรองรับทั้ง local/on-premise และ cloud
- MinIO เหมาะกับ on-premise และยังใช้ API style ใกล้ S3
- Local filesystem ควรใช้เฉพาะ development หรือ single-server pilot

ผลต่อระบบ:

- Config ใช้ `STORAGE_DRIVER=local|s3|minio`
- ไม่เก็บ raw storage path ให้ client
- Upload/download ผ่าน API หรือ signed URL ตาม policy

### D025 Queue Worker

Decision: แยก queue worker เป็น process ตั้งแต่ scaffold แรก แต่ยังอยู่ใน codebase เดียวกัน

เหตุผล:

- Export, notification, SLA calculation และ cleanup ไม่ควรรันใน request thread
- Docker Compose สามารถรัน API และ worker แยก service ได้โดยไม่เพิ่ม repo
- ลดปัญหา performance เมื่อ export หรือไฟล์ใหญ่เริ่มใช้งาน

ผลต่อระบบ:

- มี `api` process และ `worker` process
- ใช้ Redis + BullMQ
- Local dev สามารถรัน worker แยกหรือรวมผ่าน script ได้

### D026 PDF Engine

Decision: ใช้ Playwright เป็น PDF engine

เหตุผล:

- เหมาะกับ HTML/CSS based report และ document layout
- ใช้ตรวจ layout ผ่าน browser engine เดียวกับ frontend ได้
- ลดความจำเป็นในการดูแล Puppeteer แยก

ผลต่อระบบ:

- Export PDF render จาก template HTML
- Worker เป็นผู้สร้าง PDF
- ต้องมี Docker image/dependency สำหรับ Playwright runtime

### D027 Organization Schema

Decision: เพิ่ม `organizations` ตั้งแต่ schema แรก แต่ MVP ใช้ single organization เป็น default

เหตุผล:

- ลด migration ใหญ่หากเพิ่ม multi-tenant ภายหลัง
- ยังไม่เปิด multi-tenant business flow ใน MVP
- สอดคล้องกับ policy ที่ phase แรกใช้ multi-project ภายในองค์กรเดียว

ผลต่อระบบ:

- Project ต้องผูก organization
- Seed ต้องสร้าง default organization
- UI ยังไม่ต้องมี organization switcher ใน MVP

### D028 API Style

Decision: ใช้ REST เท่านั้นใน MVP และยังไม่เตรียม GraphQL

เหตุผล:

- เอกสารปัจจุบันวาง API overview เป็น REST แล้ว
- OpenAPI/Swagger ใช้เป็น contract กลางได้ตรงกว่า
- ลดจำนวน abstraction และ test surface

ผลต่อระบบ:

- Endpoint ใช้ REST resource/action pattern
- API contract รอบถัดไปทำเป็น OpenAPI
- GraphQL เป็น future consideration เท่านั้น

### D029 API Versioning

Decision: ใช้ `/api/v1` ตั้งแต่แรก

เหตุผล:

- ช่วยควบคุม breaking change หลังเริ่มใช้งานจริง
- เอกสาร API, client และ test อ้างอิง path เดียวกัน
- ค่าใช้จ่ายต่ำเมื่อกำหนดตั้งแต่ scaffold

ผลต่อระบบ:

- ทุก endpoint อยู่ใต้ `/api/v1`
- OpenAPI ระบุ version ชัดเจน
- Health check อาจอยู่นอก version ได้ เช่น `/health`

### D030 ID Strategy

Decision: ใช้ UUID สำหรับ business tables และใช้ bigint สำหรับ append-only/high-volume log table บางประเภท

เหตุผล:

- UUID เหมาะกับ entity ที่อ้างอิงข้าม module และ import/export
- Log table ขนาดใหญ่ได้ประโยชน์จาก bigint sequence ด้าน index locality และ storage
- แยก concern ระหว่าง business identity กับ event/log storage

ผลต่อระบบ:

- Business entity ใช้ `id uuid`
- Audit/access/event log ที่ high-volume ใช้ `bigint` ได้
- API ไม่ expose internal bigint log id เป็น resource หลักหากไม่จำเป็น

### D031 Form Schema

Decision: MVP ใช้ hard-coded form schema และเตรียม metadata เฉพาะ document template; form builder เป็น phase หลัง MVP

เหตุผล:

- ฟอร์มหลักยังต้องการ behavior เฉพาะ workflow, permission และ validation
- Form builder ทำให้ schema, UI, validation และ export ซับซ้อนขึ้น
- เริ่มจากฟอร์มคงที่แล้วค่อยสกัด common pattern ภายหลังปลอดภัยกว่า

ผลต่อระบบ:

- Ticket, work order, Daily Log, BOQ ฯลฯ มี DTO/table ชัดเจน
- `form_definitions` ยังไม่เป็น dependency ของ MVP workflow
- Template metadata ใช้เพื่อ export/document number ได้

### D032 Enum Strategy

Decision: ใช้ `varchar` ร่วมกับ check constraint หรือ application-level constants แทน PostgreSQL enum เป็น default

เหตุผล:

- เปลี่ยน workflow/status ได้ง่ายกว่าเมื่อระบบยัง evolve
- ลด migration friction จาก PostgreSQL enum
- ยังรักษา data integrity ผ่าน check constraint ในตารางสำคัญได้

ผลต่อระบบ:

- Status/priority/type ต้องมี constants กลางใน code
- Database ใช้ check constraint กับ field สำคัญ
- API contract ต้อง publish allowed values

### D033 Sensitive Data Encryption

Decision: MVP ใช้ TLS, password/token hashing, database/storage encryption at rest และไม่ทำ application-level field encryption เป็น default

เหตุผล:

- ยังไม่มี sensitive field ที่ต้องเข้ารหัสระดับ application เป็นพิเศษ
- Field encryption เพิ่ม key management และ query limitation
- สามารถเพิ่มเฉพาะ field ได้เมื่อ policy ระบุชัด

ผลต่อระบบ:

- Password/refresh token ต้อง hash
- Storage ต้องเปิด encryption at rest เมื่อ provider รองรับ
- Sensitive export/download ต้อง audit

### D034 Audit Log Scope

Decision: Audit log เก็บ changed fields before/after สำหรับ entity/action สำคัญ และ redact sensitive fields

เหตุผล:

- ให้ traceability เพียงพอโดยไม่ทำ log ใหญ่เกินจำเป็น
- ลดความเสี่ยงการเก็บข้อมูลลับใน audit log
- สอดคล้องกับงานอนุมัติ, permission, stock, procurement และเอกสารสำคัญ

ผลต่อระบบ:

- Audit event ต้องมี actor, action, entity, project, timestamp และ changed fields
- ไม่ log password/token/raw secret
- Download/export เอกสาร sensitive ต้องมี audit event

### D035 Reporting Query Strategy

Decision: MVP ใช้ live query + indexed views/query optimization ก่อน; materialized views เป็น phase ถัดไปเมื่อข้อมูลเยอะ

เหตุผล:

- MVP data volume ยังไม่ควรเพิ่ม complexity ของ refresh schedule
- Report requirement ยังอาจเปลี่ยนหลัง UAT
- Materialized views ควรทำจาก query ที่พิสูจน์แล้วว่าช้า/ใช้บ่อย

ผลต่อระบบ:

- ต้องออกแบบ index ตาม dashboard/report MVP
- Heavy report ให้รันผ่าน export job ได้
- เพิ่ม materialized views ใน performance phase

### D036 Legacy Data Migration

Decision: ไม่มี bulk migration เป็น default ใน MVP; รองรับ import template เฉพาะข้อมูลเริ่มต้นที่จำเป็น

เหตุผล:

- ยังไม่ยืนยันแหล่งข้อมูลเดิม
- ลด risk จาก data cleaning และ mapping ที่ไม่รู้รูปแบบ
- Import users/equipment ช่วยเริ่มใช้งานได้โดยไม่ต้องทำ migration project เต็ม

ผลต่อระบบ:

- MVP เตรียม XLSX/CSV import เฉพาะ users/equipment ตาม scope
- ถ้ามีระบบเดิมจริงต้องทำ migration assessment แยก
- File migration ยังไม่อยู่ใน MVP

### D037 Video Policy

Decision: MVP จำกัด video ด้วย file size เป็นหลัก ไม่จำกัด duration และยังไม่บีบอัด video

เหตุผล:

- Duration validation ไม่แม่นเท่า file size หากไม่ทำ video processing
- Compression เพิ่ม worker load, codec dependency และ storage workflow
- เริ่มจาก store original video แล้วค่อยเพิ่ม thumbnail/compression ภายหลัง

ผลต่อระบบ:

- ใช้ file size limit ตาม `File Storage Design.md`
- Validate MIME type และ extension
- Video preview/thumbnail เป็น phase ถัดไป

### D038 Antivirus Scope

Decision: Production และ on-premise ต้องเปิด antivirus scan สำหรับไฟล์เอกสาร/import เป็นอย่างน้อย; local dev ปิดได้

เหตุผล:

- ไฟล์ import/export และเอกสาร procurement มีความเสี่ยงสูงกว่า media ทั่วไป
- Local dev ไม่ควรถูกบล็อกด้วย dependency ภายนอก
- ขยาย scan ไปยัง media ได้ตาม policy/infra ของลูกค้า

ผลต่อระบบ:

- Upload pipeline ต้องมี scan status
- ไฟล์ที่ยัง scan ไม่ผ่านห้าม download/public access
- Local dev ใช้ mock scanner ได้

### D039 Export Retention

Decision: Generated export files หมดอายุ 30 วัน โดยเก็บ export job record และ audit log ต่อไป

เหตุผล:

- ลด storage growth จากไฟล์ที่สร้างซ้ำได้
- ยังตรวจสอบประวัติการ export ได้ผ่าน job record
- 30 วันเพียงพอสำหรับการดาวน์โหลดและตรวจทานรอบรายงานทั่วไป

ผลต่อระบบ:

- Cleanup job ลบไฟล์ export ที่หมดอายุ
- Export job มี `expires_at`
- ผู้ใช้ต้องสร้าง export ใหม่เมื่อไฟล์หมดอายุ

### D040 Ticket Media Retention

Decision: รูป/วิดีโอใน ticket เก็บอย่างน้อย 5 ปีหลัง ticket ปิด เว้นแต่โครงการกำหนดนานกว่า

เหตุผล:

- รองรับข้อพิพาท งานประกัน และการตรวจสอบย้อนหลัง
- ไม่เก็บตลอดไปโดยไม่มี lifecycle policy
- เปิดทางปรับตามสัญญาหรือนโยบายแต่ละโครงการ

ผลต่อระบบ:

- Attachment ต้องมี retention policy
- ห้ามลบ attachment สำคัญก่อนหมด retention
- Cold storage เป็น phase ถัดไปเมื่อข้อมูลเยอะ

### D041 Procurement Download Audit

Decision: ไฟล์ procurement, invoice, PO, GR และเอกสารการเงินต้อง audit download ทุกครั้ง

เหตุผล:

- เอกสารเหล่านี้ sensitive และเกี่ยวข้องกับเงิน/ผู้ขาย
- ช่วยตรวจสอบการเข้าถึงย้อนหลังได้
- สอดคล้องกับ audit requirement ของระบบ operation

ผลต่อระบบ:

- Download endpoint ต้องเขียน audit event
- Audit event ต้องระบุ actor, document, project, timestamp และ IP/user agent หากมี
- Permission check ต้องเกิดก่อนออก signed URL

### D042 Vendor Share Link

Decision: ไม่รองรับ public share link ให้ vendor ใน MVP

เหตุผล:

- Public link เพิ่มความเสี่ยงด้าน permission, expiry และ leak
- Vendor workflow ยังไม่อยู่ใน MVP
- ใช้ authenticated access หรือส่งเอกสารผ่านช่องทางภายนอกก่อน

ผลต่อระบบ:

- Signed URL ใช้เฉพาะผู้มีสิทธิ์ในระบบ
- Vendor portal/share link เป็น future module
- ไม่ต้องมี anonymous download endpoint ใน MVP

## 2026-06-13: MVP Scope Decision

ขอบเขต: ปิด Recommended Order ข้อ 3 โดยกำหนด module, form, screen, route และ API boundary ของ Phase 1 MVP

### D043 MVP Boundary

Decision: Phase 1 MVP จำกัด scope ไว้ที่ workflow แจ้งซ่อมพื้นฐานครบวงจร: login, user/role, requester policy, dashboard basic, ticket create/list/detail, assignment, status update, attachment, SLA basic และ work calendar basic

เหตุผล:

- ทำให้ระบบแรกใช้งานจริงกับงานแจ้งซ่อมได้ครบตั้งแต่รับเรื่องถึงปิด ticket
- ลดความเสี่ยงจากการดึง module ใหญ่ เช่น PM/CM/BM, Stock, Procurement, BOQ, Utility, EIA และ Daily Log เข้ามาเร็วเกินไป
- ทำให้ API contract, wireframe และ UAT รอบถัดไปมีขอบเขตแน่นพอสำหรับ scaffold project

ผลต่อระบบ:

- API contract รอบถัดไปทำเฉพาะ module MVP
- `Repair Request / Ticket Form` เป็นฟอร์มธุรกิจหลักของ MVP
- Full Work Order document, document templates, export/report ขั้นสูง และ advanced approval เลื่อนไป phase ถัดไป

รายละเอียด scope อยู่ใน `MVP Scope.md`

## 2026-06-13: MVP API Contract Decision

ขอบเขต: ปิด Recommended Order ข้อ 4 โดยกำหนด REST API contract สำหรับ module MVP

### D044 MVP API Contract

Decision: ใช้ REST API ใต้ `/api/v1` และกำหนด contract MVP เฉพาะ Auth, Me/Profile, Projects, Users, Roles, Requester Policies, Dashboard, Tickets, Attachments, SLA Policies, Work Calendars และ Audit Logs

เหตุผล:

- ตรงกับ decision เดิมที่เลือก REST และ API versioning ตั้งแต่แรก
- จำกัด contract ให้สอดคล้องกับ MVP scope เพื่อไม่ให้ backend scaffold บวมเกิน Phase 1
- มี endpoint, DTO, response, error, pagination/filter/sort, permission และ project scope ครบพอสำหรับ frontend, backend และ UAT

ผลต่อระบบ:

- Backend scaffold ต้องเปิด Swagger ที่ `/api/docs` และ OpenAPI JSON ที่ `/api/docs-json`
- NestJS DTO และ Swagger decorator ต้องเป็น source ของ machine-readable contract หลังเริ่ม code
- Module นอก MVP ยังไม่ต้องทำ endpoint contract ใน Phase 1

รายละเอียด contract อยู่ใน `MVP API Contract.md`

## 2026-06-13: MVP Wireframe และ Form Detail Decision

ขอบเขต: ปิด Recommended Order ข้อ 5 โดยกำหนด wireframe, form detail, state, responsive behavior, component variants และ permission/action matrix ของ MVP

### D045 MVP Wireframe And Form Detail

Decision: ใช้ text wireframe เป็น design contract รอบแรกสำหรับ MVP screens และใช้ form detail ใน `MVP Wireframes and Form Detail.md` เป็น baseline ก่อน scaffold UI

เหตุผล:

- เพียงพอสำหรับเริ่มทำ API-driven UI โดยยังไม่ต้องเสียเวลาทำ visual prototype เต็ม
- ครอบคลุม behavior สำคัญ เช่น empty/loading/error/permission denied, mobile layout, drawer/modal และ action permission
- แยก template จริงของ DOCX/XLSX ออกจาก MVP scaffold เพื่อลด scope ตาม decision เดิม

ผลต่อระบบ:

- Frontend scaffold ต้องสร้างหน้าตาม routes และ wireframe ในเอกสารนี้
- Form validation ต้อง map กับ `MVP API Contract.md`
- Ticket running number ใช้ `TICKET-{PROJECT_CODE}-{YYYY}-{000001}`
- DOCX/XLSX template จริงยังเป็น backlog หลัง MVP scaffold

รายละเอียดอยู่ใน `MVP Wireframes and Form Detail.md`

## 2026-06-13: MVP Acceptance Criteria และ UAT Decision

ขอบเขต: ปิด Recommended Order ข้อ 6 โดยกำหนด acceptance criteria, UAT checklist, fixture/sample data และ automated test scope สำหรับ MVP

### D046 MVP Acceptance And UAT

Decision: ใช้ `MVP Acceptance Criteria and UAT Checklist.md` เป็น baseline สำหรับรับงาน MVP และวาง test coverage ก่อน scaffold project

เหตุผล:

- ทำให้ flow หลักตั้งแต่ login ถึง close ticket มีเกณฑ์ผ่าน/ไม่ผ่านชัดเจน
- ผูก UAT เข้ากับ API contract, wireframe และ fixture seed เพื่อให้ backend/frontend/test ใช้ข้อมูลชุดเดียวกัน
- ลดความเสี่ยงที่เริ่ม code แล้วนิยาม done ไม่ตรงกัน

ผลต่อระบบ:

- Scaffold project ต้องเตรียม seed data ตาม fixture ที่กำหนด
- Test plan ต้องครอบคลุม unit, integration และ e2e scope ในเอกสารนี้
- UAT ต้องทดสอบ permission และ project scope เป็น scenario หลัก ไม่ใช่เฉพาะ happy path

รายละเอียดอยู่ใน `MVP Acceptance Criteria and UAT Checklist.md`
