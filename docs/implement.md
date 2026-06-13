# Maintix Implementation Plan

เอกสารนี้เป็นสรุปแผนออกแบบและขอบเขตการพัฒนาระบบ Maintix สำหรับระบบแจ้งซ่อมและบริหารงานซ่อมบำรุงอาคาร เช่น คอนโด สำนักงาน และหมู่บ้าน ใช้เป็นเอกสารตรวจสอบ ปรับปรุง และยืนยัน requirement ก่อนเริ่ม implement จริง

## 1. เป้าหมายระบบ

Maintix เป็นระบบบริหารงานซ่อมบำรุงแบบ Web Application รองรับการใช้งานทั้ง Local และ Production โดยครอบคลุม:

- ระบบแจ้งซ่อม
- Defect & Warranty Claim / งานประกันผลงานอาคาร
- SLA และการนับเวลาทำงาน
- User, Role และ Permission
- Dashboard
- PM / CM / BM
- Equipment List
- Equipment Lifecycle Analysis / วิเคราะห์อายุการใช้งานอุปกรณ์
- Pause / Resume ใบงาน
- Stock / Inventory
- Inventory & Procurement / เอกสารพัสดุและจัดซื้อจัดจ้าง
- BOQ
- Utility Meter Reading ไฟฟ้าและน้ำประปา
- EIA Monitoring
- Daily Log Sheet / บันทึกการตรวจเช็กรายวัน
- Reporting & Planning
- Weekly / Monthly Operation Report
- Export เอกสาร XLSX, CSV, PDF, DOCX และเอกสารอื่นในอนาคต

## 2. กลุ่มผู้ใช้งาน

ระบบรองรับกลุ่มผู้ใช้งานหลัก:

- Super Admin
- Project Admin
- Manager / ผู้จัดการ
- Supervisor / หัวหน้าช่าง
- Technician / ช่าง
- Juristic / นิติ
- Building Admin / แอดมินอาคาร
- Employee / พนักงาน
- Resident / ลูกบ้าน
- Tenant / ผู้เช่า
- Security / รปภ. กรณีงาน Critical เช่น FA
- Vendor / ผู้รับเหมา กรณีขยายระบบในอนาคต

## 3. Environment

รองรับการใช้งาน:

- Local: สำหรับติดตั้งภายในองค์กรหรือเครื่อง server ภายใน
- Production: สำหรับใช้งานจริงบน cloud หรือ server องค์กร

แนวทาง config:

```env
APP_ENV=local|production
DATABASE_URL=
STORAGE_DRIVER=local|s3
MAIL_DRIVER=
LINE_CHANNEL_TOKEN=
```

Storage:

- Local storage สำหรับ local
- S3-compatible storage สำหรับ production เช่น AWS S3, MinIO, DigitalOcean Spaces

## 4. Tech Stack แนะนำ

Frontend:

- React หรือ Next.js
- Tailwind CSS
- shadcn/ui หรือ Material UI

Backend:

- Node.js + NestJS
- หรือ Laravel
- หรือ Django

Database:

- PostgreSQL

Document / Export:

- XLSX: exceljs หรือ library เทียบเท่า
- CSV: fast-csv หรือ native stream
- DOCX: docxtemplater หรือ equivalent
- PDF: Playwright / Puppeteer / wkhtmltopdf ตาม stack

Deployment:

- Docker Compose สำหรับ local
- Docker + Nginx + PostgreSQL สำหรับ production

## 5. Module: Authentication, User และ Permission

### 5.1 User Management

ข้อมูลผู้ใช้:

- ชื่อ-นามสกุล
- เบอร์โทร
- อีเมล / username
- รหัสผ่าน
- Role
- โครงการที่สังกัด
- ห้อง / ยูนิต / แผนก
- สถานะ active / inactive

ฟีเจอร์:

- เพิ่ม / แก้ไข / ปิดใช้งานผู้ใช้
- Reset password
- Import user จาก XLSX / CSV
- ผูกผู้ใช้กับหลายโครงการ
- Audit log การเปลี่ยนแปลงข้อมูลสำคัญ

### 5.2 Role-Based Access Control

ระบบใช้ RBAC เป็นหลัก โดยกำหนด permission ย่อยตาม module

ตัวอย่าง Role:

- Super Admin: จัดการทุกโครงการ ทุกระบบ
- Project Admin: จัดการเฉพาะโครงการตัวเอง
- Manager: ดูรายงาน อนุมัติ ปรับแผนและ SLA
- Supervisor: มอบหมายงาน ติดตามงานทีมช่าง
- Technician: ดูใบงานที่ได้รับ อัปเดตงาน
- Resident/User: ดูและติดตามใบงานของตัวเองตาม policy

ตัวอย่าง permission หลัก:

```text
dashboard.view
dashboard.view_project
dashboard.view_all
dashboard.export

ticket.create
ticket.view_all
ticket.view_own
ticket.assign
ticket.update_status
ticket.close

user.manage
role.manage
sla.manage
holiday.manage
report.view
setting.manage
```

## 6. Module: Requester Policy

ระบบต้องกำหนดได้ว่า role ใดสามารถเป็นผู้แจ้งซ่อมได้

Role ที่เลือกได้:

- นิติ
- แอดมินอาคาร
- ลูกบ้าน
- พนักงาน
- ผู้เช่า

ค่าเริ่มต้น:

- นิติ: เปิด
- แอดมินอาคาร: เปิด
- พนักงาน: เปิด
- ลูกบ้าน: ปิด
- ผู้เช่า: ปิด

การทำงาน:

- ผู้ไม่มีสิทธิ์จะไม่เห็นปุ่มแจ้งซ่อมใหม่
- เข้า URL สร้างใบงานโดยตรงไม่ได้
- API ต้องตอบกลับ 403 Forbidden
- สามารถตั้งค่าแยกตามโครงการได้

Database:

```text
ticket_requester_policies
- id
- project_id
- role_key
- can_create_ticket
- created_at
- updated_at
```

Permission:

```text
ticket.create
ticket.create_as_requester
ticket.requester_policy.manage
```

## 7. Module: Repair Request / Ticket

### 7.1 การสร้างใบแจ้งซ่อม

ข้อมูลใบแจ้งซ่อม:

- ประเภทสถานที่: คอนโด / สำนักงาน / หมู่บ้าน
- โครงการ
- อาคาร
- ชั้น
- ห้อง / บ้านเลขที่ / พื้นที่
- หมวดงาน
- รายละเอียดปัญหา
- รูปภาพ / วิดีโอ / เอกสารแนบ
- Priority
- ช่องทางติดต่อ
- เวลาที่สะดวกให้เข้าซ่อม
- ผู้แจ้ง
- ผู้รับผิดชอบ

### 7.2 สถานะใบงาน

สถานะพื้นฐาน:

```text
รอรับเรื่อง
รับเรื่องแล้ว
รอมอบหมายช่าง
กำลังดำเนินการ
รออะไหล่
รออนุมัติ
นัดหมายใหม่
หยุดใบงาน
แก้ไขเสร็จแล้ว
รอยืนยันจากผู้แจ้ง
ปิดงาน
ยกเลิก
เกิน SLA
```

### 7.3 หมวดงาน

หมวดงานหลัก:

- ไฟฟ้า
- ประปา
- แอร์ / HVAC
- อินเทอร์เน็ต
- ลิฟต์
- โครงสร้าง
- ความสะอาด
- ความปลอดภัย
- ระบบ FA / Fire Alarm System
- CCTV
- Access Control
- Generator
- Fire Pump
- Lighting
- Sanitary
- อื่น ๆ

### 7.4 ระบบ FA

ระบบ FA ถือเป็นหมวดงานสำคัญด้านความปลอดภัย

ตัวอย่าง subcategory:

- Fire Alarm Control Panel Alarm / Fault
- Smoke Detector Fault
- Heat Detector Fault
- Manual Call Point เสีย
- Bell / Horn / Strobe ไม่ทำงาน
- Module Input / Output เสีย
- สายสัญญาณขาด / Short / Open Circuit
- Battery Backup เสื่อม
- False Alarm
- ทดสอบระบบ FA

แนวทาง SLA:

- Alarm จริง / Alarm ค้าง: Critical
- Panel Fault: High
- Detector Fault: High
- Battery Fault: Medium / High
- Test System: Low / Medium

งาน Critical ของ FA อาจนับ SLA แบบ 24/7 และแจ้งเตือนทันทีไปยังนิติ แอดมิน หัวหน้าช่าง รปภ. และผู้จัดการ

## 8. Module: Defect & Warranty Claim

ใช้จัดการงานประกันผลงานอาคาร งาน defect หลังส่งมอบ งานรับประกันจากผู้รับเหมา/ผู้ขาย และการติดตาม claim จนกว่าจะปิดงาน

ระบบนี้ควรแยกจาก Repair Ticket ทั่วไป เพราะ Defect/Warranty ต้องมีข้อมูลสัญญา ระยะประกัน ผู้รับผิดชอบ vendor หลักฐาน และสถานะการ claim โดยเฉพาะ

### 8.1 ประเภทงาน

- Defect งานก่อสร้าง / งานส่งมอบ
- Defect พื้นที่ส่วนกลาง
- Defect ห้อง / ยูนิต / บ้าน
- Warranty Claim อุปกรณ์
- Warranty Claim งานระบบ
- Warranty Claim งานผู้รับเหมา
- Rework / งานแก้ซ้ำ
- Punch List ก่อนรับมอบ

### 8.2 ข้อมูล Defect / Warranty Claim

- เลขที่ claim
- โครงการ
- อาคาร / ชั้น / ห้อง / พื้นที่
- หมวดงาน
- รายละเอียดปัญหา
- รูปภาพก่อนแก้ไข
- วิดีโอ / เอกสารแนบ
- วันที่พบ defect
- วันที่แจ้ง vendor
- ผู้แจ้ง
- ผู้รับผิดชอบภายใน
- Vendor / Contractor / Supplier
- สัญญา / PO / Warranty reference
- วันที่เริ่มประกัน
- วันที่หมดประกัน
- สถานะอยู่ในประกันหรือหมดประกัน
- Priority
- SLA / Due date
- ค่าใช้จ่ายที่ claim ได้
- หมายเหตุ

### 8.3 สถานะ Claim

```text
Draft
Submitted
Verified
Rejected
Claim Sent
Vendor Acknowledged
Scheduled
In Progress
Rework Required
Completed
Pending Inspection
Accepted
Closed
Out of Warranty
Cancelled
```

### 8.4 Flow ตัวอย่าง

```text
พบ defect / warranty issue
-> สร้าง Defect Claim
-> ตรวจสอบว่าอยู่ในประกันหรือไม่
-> ส่ง claim ไป vendor
-> vendor รับทราบและนัดแก้ไข
-> ดำเนินการแก้ไข
-> ตรวจรับผลงาน
-> ถ้าไม่ผ่าน สร้าง rework
-> ถ้าผ่าน ปิด claim
```

### 8.5 Warranty Rule

ระบบควรรองรับ:

- ระยะประกันตามประเภทงาน
- ระยะประกันตาม equipment
- ระยะประกันตาม vendor / contract
- ตรวจอัตโนมัติว่ายังอยู่ในประกันหรือไม่
- แจ้งเตือนก่อนหมดประกัน
- แยกค่าใช้จ่ายที่ vendor รับผิดชอบกับค่าใช้จ่ายโครงการ

### 8.6 Inspection และ Acceptance

หลัง vendor แจ้งเสร็จ ต้องมีขั้นตอนตรวจรับ:

- ตรวจผ่าน / ไม่ผ่าน
- บันทึกหมายเหตุ
- แนบรูปหลังแก้ไข
- ลายเซ็นผู้ตรวจรับ ถ้าต้องการ
- บันทึกวันที่ accepted_at
- ถ้าไม่ผ่าน สร้าง rework และนับรอบแก้ไข

### 8.7 เชื่อมกับระบบอื่น

- Ticket: แปลง ticket เป็น defect/warranty claim ได้
- Work Order: สร้าง work order ภายในเพื่อตรวจสอบหรือประสานงาน
- Equipment: ผูก claim กับอุปกรณ์ที่ยังอยู่ในประกัน
- Procurement: ผูกกับ PO / vendor / supplier
- BOQ: ใช้เปรียบเทียบค่าใช้จ่ายถ้าหมดประกัน
- Stock: ใช้บันทึกอะไหล่ที่โครงการออกเอง
- Document Template: ออกหนังสือแจ้ง defect / claim letter
- Reporting: สรุป claim ตาม vendor, project, warranty status

### 8.8 รายงาน Defect / Warranty

- Defect Summary Report
- Warranty Claim Report
- Open Defect Aging
- Vendor Pending Action
- Rework Report
- Warranty Expiry Report
- Claim Cost Report
- Defect by Area / Category / Vendor

Database:

```text
defect_claims
defect_claim_attachments
defect_claim_status_logs
defect_claim_inspections
defect_claim_reworks
warranty_contracts
warranty_contract_items
warranty_claim_costs
```

Permission:

```text
defect.view
defect.create
defect.update
defect.verify
defect.submit_claim
defect.assign_vendor
defect.inspect
defect.close
defect.export
warranty_contract.manage
```

## 9. Module: SLA

ระบบ SLA ต้องรองรับ:

- กำหนด SLA ตามหมวดงาน
- กำหนด SLA ตาม priority
- กำหนด SLA แยกตามโครงการ
- นับเฉพาะเวลาทำงาน
- ข้ามวันหยุด
- หยุดนับเมื่อ pause
- หยุดนับเมื่อรออะไหล่ / รออนุมัติ / รอผู้แจ้ง / รอ vendor ตาม policy
- แจ้งเตือนก่อนเกิน SLA
- แสดงใกล้เกิน SLA และเกิน SLA
- รายงาน SLA รายสัปดาห์ / รายเดือน

ตัวอย่าง SLA:

| Priority | ตัวอย่าง | เวลารับเรื่อง | เวลาดำเนินการ |
| --- | --- | ---: | ---: |
| Critical | น้ำรั่วหนัก, FA Alarm, ไฟดับทั้งชั้น | 15 นาที | 4 ชั่วโมง |
| High | แอร์เสีย, ประตูเสีย, FA Fault | 30 นาที | 8 ชั่วโมง |
| Medium | หลอดไฟเสีย, ก๊อกน้ำหยด | 2 ชั่วโมง | 2 วัน |
| Low | งานทั่วไป | 1 วัน | 5 วัน |

Database:

```text
sla_policies
sla_logs
```

Permission:

```text
sla.manage
sla.view
```

## 10. Module: Work Calendar และ Holiday

รองรับ:

- วันหยุดองค์กร
- วันหยุดโครงการ
- เวลาทำงานของทีมช่าง
- เวรช่าง
- วันลา / ช่างไม่พร้อมรับงาน
- Emergency 24/7

ตัวอย่าง:

- จันทร์-ศุกร์ 08:30-17:30
- เสาร์ 08:30-12:00
- หยุดวันอาทิตย์
- งาน Critical นับ 24/7

Database:

```text
work_calendars
holidays
technician_schedules
```

Permission:

```text
holiday.manage
work_calendar.manage
technician_schedule.manage
```

## 11. Module: Pause / Resume Work Order

ใช้หยุดใบงานชั่วคราวและหยุดนับ SLA ตาม policy

เหตุผลการหยุด:

- รออะไหล่
- รออนุมัติ
- รอผู้แจ้งซ่อมยืนยัน
- รอเข้าพื้นที่
- รอผู้รับเหมา
- รอเอกสาร
- รอวันนัดหมาย
- หยุดชั่วคราวโดยแอดมิน
- อื่น ๆ

การทำงาน:

- กดหยุดใบงาน
- เลือกเหตุผล
- ใส่หมายเหตุ
- แนบเอกสาร / รูปภาพได้
- ระบบบันทึกเวลาเริ่มหยุด
- SLA หยุดนับถ้า policy กำหนด
- กด Resume เพื่อเริ่มนับต่อ
- บันทึกประวัติทุกครั้งใน audit trail

Database:

```text
work_order_pauses
- id
- work_order_id
- pause_reason
- pause_note
- paused_by
- paused_at
- resume_note
- resumed_by
- resumed_at
- duration_minutes
- affects_sla
- created_at
- updated_at
```

Permission:

```text
work_order.pause
work_order.resume
work_order.pause_override
work_order.pause_reason.manage
```

Dashboard:

- ใบงานที่หยุดอยู่
- ใบงานหยุดเกิน X วัน
- เหตุผลการหยุดยอดนิยม
- เวลาหยุดรวมตามโครงการ
- งานที่รออะไหล่
- งานที่รออนุมัติ

## 12. Module: Dashboard

Dashboard เป็นหน้าแรกหลัง login และแสดงข้อมูลตาม role

### 11.1 Widget หลัก

- Summary Cards
- SLA Gauge
- Ticket Trend Chart
- Category Bar Chart
- Priority Pie / Donut Chart
- Urgent Ticket Table
- Technician Workload
- Equipment Lifecycle / Replacement Risk
- Recent Activity
- Calendar / Holiday Snapshot
- Export Shortcut

### 11.2 ข้อมูลสรุป

- งานทั้งหมด
- งานใหม่
- งานกำลังดำเนินการ
- งานรออะไหล่
- งานหยุดอยู่
- งานเสร็จแล้ว
- งานปิดแล้ว
- งานใกล้เกิน SLA
- งานเกิน SLA

### 11.3 Dashboard ตาม Role

Resident / User:

- ใบงานของฉัน
- สถานะล่าสุด
- งานรอยืนยัน
- ปุ่มแจ้งซ่อมใหม่ตาม requester policy

Technician:

- งานที่ได้รับมอบหมาย
- งานวันนี้
- งานเกิน SLA
- งานรออะไหล่
- ปุ่มอัปเดตสถานะเร็ว

Supervisor:

- งานใหม่รอมอบหมาย
- โหลดงานของช่างแต่ละคน
- งานใกล้เกิน SLA
- งานเกิน SLA
- ประสิทธิภาพทีม

Project Admin / Manager:

- ภาพรวมโครงการ
- SLA Compliance
- อุปกรณ์ใกล้หมดอายุ / เสี่ยงสูง
- งานตามหมวดหมู่
- งานตามอาคาร / พื้นที่
- รายงานประจำเดือน
- Export XLSX / PDF

Super Admin:

- ภาพรวมทุกโครงการ
- เปรียบเทียบ SLA แต่ละโครงการ
- จำนวนผู้ใช้งาน
- สถานะ export jobs
- สถานะระบบ

### 11.4 API ตัวอย่าง

```text
GET /dashboard/summary
GET /dashboard/sla
GET /dashboard/tickets-trend
GET /dashboard/by-category
GET /dashboard/by-priority
GET /dashboard/urgent-tickets
GET /dashboard/technician-workload
GET /dashboard/equipment-lifecycle
GET /dashboard/recent-activity
```

## 13. Module: PM / CM / BM

### 12.1 นิยาม

PM = Preventive Maintenance งานบำรุงรักษาตามแผน

CM = Corrective Maintenance งานซ่อมแก้ไขเมื่อพบปัญหา

BM = Breakdown Maintenance งานซ่อมกรณีอุปกรณ์เสียกะทันหัน หยุดทำงาน หรือกระทบการให้บริการทันที

ประเภทใบงาน:

- Repair Request
- PM Work Order
- CM Work Order
- BM Work Order
- Inspection
- Emergency

### 12.2 PM Planning

ฟีเจอร์:

- สร้าง PM Plan
- เลือก equipment
- กำหนดความถี่ รายวัน / รายสัปดาห์ / รายเดือน / รายไตรมาส / รายปี
- วันที่เริ่ม / สิ้นสุด
- เวลาดำเนินการ
- ผู้รับผิดชอบ
- Checklist
- SLA
- แจ้งเตือนล่วงหน้า

ตัวอย่าง PM:

- ตรวจระบบ FA รายเดือน
- ตรวจ Fire Pump ทุกสัปดาห์
- ล้างแอร์ทุก 6 เดือน
- ตรวจ Generator รายเดือน
- ตรวจ MDB รายไตรมาส
- ตรวจ CCTV รายเดือน

### 12.3 PM Auto Generate

ระบบสร้าง PM Work Order อัตโนมัติจากแผน:

- สร้างล่วงหน้า 7 วัน
- สร้างทุกวันที่ 1 ของเดือน
- ข้ามวันหยุด
- เลื่อนไปวันทำงานถัดไป
- มอบหมายช่างอัตโนมัติ
- แจ้งเตือนผู้รับผิดชอบ

สถานะ PM:

```text
Scheduled
Generated
Assigned
In Progress
Completed
Skipped
Overdue
Cancelled
```

### 12.4 CM Auto

CM สร้างได้จาก:

- ใบแจ้งซ่อม
- ผล PM ที่ไม่ผ่าน
- ช่าง / แอดมินสร้างเอง
- Equipment มีสถานะ Fault
- Utility anomaly
- EIA non-compliance

ถ้า checklist PM ไม่ผ่าน ระบบสามารถ:

- สร้าง CM อัตโนมัติ
- เปลี่ยนสถานะ equipment เป็น Fault
- แจ้งหัวหน้าช่าง
- แนบผลตรวจเข้าประวัติ equipment

### 12.5 Breakdown Maintenance (BM)

BM ใช้สำหรับกรณีอุปกรณ์หรือระบบเสียกะทันหัน ทำงานไม่ได้ หรือทำให้บริการอาคารหยุดชะงัก เช่น ปั๊มน้ำหยุดทำงาน ลิฟต์ค้าง ไฟฟ้าดับบางส่วน Generator start ไม่ติด หรือระบบ FA เกิด fault critical

BM ควรแยกจาก CM เพราะต้องวัด downtime, response time, repair time และ root cause อย่างชัดเจน

ตัวอย่าง Breakdown:

- ปั๊มน้ำเสียและจ่ายน้ำไม่ได้
- ลิฟต์หยุดทำงาน / ลิฟต์ค้าง
- Fire Alarm Panel Fault critical
- Generator ไม่ทำงานตอนทดสอบหรือไฟดับ
- MDB / Breaker trip ซ้ำ
- CCTV / Access Control ล่มทั้งระบบ
- ระบบบำบัดน้ำเสียหยุดทำงาน
- แอร์ส่วนกลางเสียและกระทบพื้นที่บริการ

ข้อมูลเฉพาะของ BM:

- Equipment ที่ breakdown
- เวลาเริ่มเสีย / breakdown_at
- เวลาเริ่มเข้าซ่อม
- เวลากลับมาใช้งานได้ / restored_at
- Downtime รวม
- อาการเสีย
- Root cause
- Corrective action
- อะไหล่ที่ใช้
- ผู้รับผิดชอบ
- ผลกระทบต่อพื้นที่ / ผู้ใช้งาน
- มี workaround หรือไม่
- ต้อง follow-up PM / CM หรือไม่

สถานะ BM:

```text
Reported
Acknowledged
Assigned
In Diagnosis
Repairing
Waiting Parts
Waiting Vendor
Restored
Monitoring
Closed
Cancelled
```

SLA สำหรับ BM:

- BM ของอุปกรณ์ critical ควรมี SLA แบบ 24/7 ได้
- เริ่มนับ response time ตั้งแต่เวลาที่ reported
- เริ่มนับ downtime ตั้งแต่ breakdown_at จนถึง restored_at
- Pause ได้เฉพาะเหตุผลที่อนุญาต เช่น waiting parts / waiting vendor และยังต้องเก็บ downtime จริงแยกจาก SLA exclusion

Root Cause Category:

- Wear and tear
- Lack of PM
- Electrical fault
- Mechanical fault
- Human error
- Vendor / installation issue
- Environment issue
- Unknown

การเชื่อมกับระบบอื่น:

- Equipment: เพิ่มประวัติ breakdown และอัปเดต lifecycle score
- SLA: วัด response / restore / repair SLA
- Stock: เบิกอะไหล่จาก BM
- BOQ: ทำ BOQ ถ้าต้องซ่อมใหญ่
- Procurement: สร้าง PR ถ้ารออะไหล่หรือ vendor
- Pause: หยุด SLA ได้ตาม policy แต่ยังเก็บ downtime จริง
- Reporting: สรุป BM, downtime, root cause, MTTR, MTBF

รายงาน BM:

- Breakdown Summary Report
- Downtime Report
- MTTR / MTBF by Equipment
- Breakdown by Category
- Breakdown by Root Cause
- Critical Equipment Breakdown Report

Database:

```text
pm_plans
pm_plan_equipments
pm_checklists
pm_checklist_items
work_orders
work_order_checklist_results
cm_links
breakdown_events
breakdown_root_causes
```

Permission:

```text
pm_plan.view
pm_plan.create
pm_plan.update
pm_plan.generate
cm.create
cm.update
bm.create
bm.update
bm.close
bm.root_cause.manage
work_order.assign
work_order.close
```

## 14. Module: Equipment List

ข้อมูลอุปกรณ์:

- รหัสอุปกรณ์
- ชื่ออุปกรณ์
- หมวดระบบ
- โครงการ
- อาคาร
- ชั้น
- พื้นที่
- ห้อง
- ยี่ห้อ
- รุ่น
- Serial No.
- วันที่ติดตั้ง
- วันที่หมดประกัน
- สถานะ ใช้งาน / ชำรุด / ปิดใช้งาน / รื้อถอน
- ผู้รับผิดชอบ
- รูปภาพ
- ไฟล์แนบ
- QR Code / Barcode

หมวด Equipment:

- ระบบไฟฟ้า
- ระบบประปา
- HVAC
- ระบบ FA
- ระบบปั๊มน้ำ
- ระบบบำบัดน้ำเสีย
- ลิฟต์
- CCTV
- Access Control
- Generator
- Fire Pump
- Lighting
- Sanitary

Import:

- เพิ่มเองทีละรายการ
- Import XLSX
- Import CSV
- Import จาก template
- Bulk update
- Export equipment XLSX

Template:

```text
equipment_code
equipment_name
category
project
building
floor
area
brand
model
serial_no
install_date
warranty_expire_date
status
```

### 14.1 วิเคราะห์อายุการใช้งานอุปกรณ์ (Equipment Lifecycle Analysis)

สถานะปัจจุบันในแผนก่อนเพิ่ม: มีข้อมูลวันที่ติดตั้งและวันที่หมดประกันใน Equipment แล้ว แต่ยังไม่มีระบบวิเคราะห์อายุการใช้งาน คาดการณ์การเสื่อมสภาพ หรือแผนเปลี่ยนทดแทน

ฟีเจอร์นี้ใช้วิเคราะห์ว่าอุปกรณ์แต่ละรายการอยู่ในช่วงอายุใด ควรซ่อมต่อ ทำ PM เพิ่ม หรือวางแผนเปลี่ยนทดแทน โดยอ้างอิงจากอายุจริง ประวัติ PM/CM/BM ค่าใช้จ่าย downtime และความถี่การเสีย

ข้อมูลที่ใช้วิเคราะห์:

- วันที่ติดตั้ง
- อายุใช้งานที่คาดหวังตามประเภทอุปกรณ์
- วันที่หมดประกัน
- ประวัติ PM
- ประวัติ CM
- จำนวนครั้งที่เสีย
- ค่าใช้จ่ายซ่อมสะสม
- ค่าอะไหล่ที่ใช้
- Downtime
- MTTR / Mean Time To Repair
- MTBF / Mean Time Between Failures
- สถานะปัจจุบันของอุปกรณ์
- Criticality ของอุปกรณ์ เช่น Critical / High / Medium / Low

ค่าที่ระบบควรคำนวณ:

- อายุใช้งานปัจจุบัน
- อายุใช้งานคงเหลือโดยประมาณ
- % Life Used
- Replacement Risk Score
- Maintenance Cost Ratio
- Failure Frequency
- Warranty Status
- Recommendation: ใช้งานต่อ / เพิ่ม PM / ตรวจพิเศษ / วางแผนเปลี่ยน / เปลี่ยนเร่งด่วน

ตัวอย่าง policy อายุการใช้งาน:

```text
Smoke Detector: 8-10 ปี
Battery FA: 2-3 ปี
Fire Pump: 10-15 ปี
Generator: 10-15 ปี
CCTV Camera: 5-7 ปี
Access Control Reader: 5-7 ปี
Air Conditioner: 8-12 ปี
Water Pump: 7-10 ปี
Lighting Fixture: 5-10 ปี
```

Alert ที่ควรมี:

- อุปกรณ์ใกล้หมดอายุใช้งาน
- อุปกรณ์หมดประกันแล้ว
- ค่าใช้จ่ายซ่อมสูงผิดปกติ
- เสียบ่อยเกิน threshold
- Downtime สูง
- อุปกรณ์ Critical เสี่ยงสูง
- ควรจัดทำ BOQ / PR สำหรับเปลี่ยนทดแทน

การเชื่อมกับระบบอื่น:

- PM: แนะนำเพิ่มรอบ PM สำหรับอุปกรณ์เสี่ยง
- CM: ใช้ประวัติ CM วิเคราะห์ failure
- Stock: ดูอะไหล่ที่ใช้กับอุปกรณ์
- BOQ: สร้าง BOQ เปลี่ยนทดแทน
- Procurement: สร้าง PR / PO สำหรับจัดซื้ออุปกรณ์ใหม่
- Dashboard: แสดงอุปกรณ์เสี่ยงสูงและใกล้หมดอายุ
- Reporting: รวมในรายงาน Weekly / Monthly และ Executive Summary

รายงาน:

- Equipment Lifecycle Report
- Equipment Replacement Plan
- Asset Aging Report
- High Risk Equipment Report
- Maintenance Cost by Equipment
- MTTR / MTBF Report
- Warranty Expiry Report

Database:

```text
equipments
equipment_categories
equipment_locations
equipment_maintenance_history
equipment_import_jobs
equipment_lifecycle_profiles
equipment_lifecycle_scores
equipment_replacement_plans
```

Permission:

```text
equipment.view
equipment.create
equipment.update
equipment.import
equipment.export
equipment.lifecycle.view
equipment.lifecycle.manage
equipment.replacement_plan.manage
```

## 15. Module: Stock / Inventory

ใช้จัดการอะไหล่ วัสดุ เครื่องมือ และอุปกรณ์สิ้นเปลือง

### 15.1 ฟีเจอร์หลัก

- เพิ่มสินค้า / อะไหล่
- จัดหมวดหมู่สินค้า
- รับเข้า stock
- เบิกใช้กับใบงาน
- คืนของเข้าคลัง
- โอนย้ายคลัง
- ปรับยอด stock
- ตั้งขั้นต่ำ min stock
- แจ้งเตือนของใกล้หมด
- Import XLSX / CSV
- Export XLSX / CSV
- ประวัติการเคลื่อนไหว

### 15.2 คลังสินค้า

รองรับหลายคลัง:

- คลังกลาง
- คลังโครงการ
- คลังอาคาร
- คลังช่าง
- คลังรถช่าง

### 15.3 ข้อมูลสินค้า

- รหัสสินค้า
- ชื่อสินค้า
- หมวดหมู่
- หน่วยนับ
- ยี่ห้อ
- รุ่น
- Serial No. ถ้ามี
- Barcode / QR Code
- คลังที่เก็บ
- จำนวนคงเหลือ
- จำนวนขั้นต่ำ
- ราคาเฉลี่ย
- Supplier
- รูปภาพ
- ไฟล์แนบ
- สถานะ

### 15.4 การเบิกอะไหล่กับใบงาน

Flow แบบอนุมัติ:

- ช่างขอเบิกอะไหล่
- หัวหน้าช่าง / แอดมินอนุมัติ
- ระบบตัด stock
- บันทึกต้นทุนเข้าใบงาน
- คืน stock ได้ถ้าใช้ไม่ครบ

Flow แบบง่าย:

- ช่างเลือกอะไหล่ที่ใช้
- ระบบตัด stock ทันที

### 15.5 Stock Movement

ทุก movement ต้องมี log:

- รับเข้า
- เบิกใช้
- คืนของ
- โอนย้าย
- ปรับยอด
- ยกเลิกรายการ

Database:

```text
inventory_items
inventory_categories
warehouses
stock_balances
stock_movements
stock_adjustments
stock_transfers
stock_transfer_items
work_order_parts
purchase_requests
suppliers
```

Permission:

```text
stock.view
stock.create
stock.update
stock.import
stock.export
stock.receive
stock.issue
stock.return
stock.transfer
stock.adjust
stock.approve
stock.report.view
supplier.manage
```

### 15.6 เอกสารพัสดุและจัดซื้อจัดจ้าง (Inventory & Procurement)

สถานะปัจจุบันในแผน: มี `Stock / Inventory` แล้ว และมี `purchase_requests` กับ `suppliers` อยู่ใน database overview แต่ยังไม่ครบระดับ workflow เอกสารจัดซื้อจัดจ้าง จึงเพิ่มส่วนนี้เพื่อให้ครอบคลุมตั้งแต่ขอซื้อ ขอราคา อนุมัติ สั่งซื้อ รับของ และปิดเอกสาร

ใช้สำหรับ:

- ขอซื้ออะไหล่ วัสดุ และอุปกรณ์
- ขอจัดจ้างผู้รับเหมา / vendor
- ขอราคาและเปรียบเทียบราคา
- ออกใบสั่งซื้อ
- รับสินค้าเข้าคลัง
- ผูกต้นทุนกลับไปยัง Work Order, BOQ, PM/CM/BM และ Project
- เก็บเอกสารแนบ เช่น ใบเสนอราคา PDF, TOR, สัญญา, ใบส่งของ และใบแจ้งหนี้

เอกสารที่ควรรองรับ:

- ใบขอซื้อ / Purchase Request (PR)
- ใบขอราคา / Request for Quotation (RFQ)
- ใบเสนอราคา / Supplier Quotation
- ตารางเปรียบเทียบราคา / Quotation Comparison
- ใบสั่งซื้อ / Purchase Order (PO)
- ใบรับสินค้า / Goods Receipt (GR)
- ใบส่งของ / Delivery Note
- ใบแจ้งหนี้ / Invoice
- ใบลดหนี้ / Credit Note ถ้าต้องการในอนาคต
- เอกสารจัดจ้างบริการ / Service Procurement

แหล่งที่มาของ PR:

- Stock ต่ำกว่าขั้นต่ำ
- ใบงานหยุดเพราะรออะไหล่
- BOQ ที่อนุมัติแล้ว
- PM/CM/BM ต้องใช้อะไหล่หรือบริการ
- ผู้ใช้สร้างเอง
- EIA / Utility / Daily Log พบปัญหาที่ต้องจัดซื้อหรือจัดจ้าง

สถานะ PR:

```text
Draft
Submitted
Approved
Rejected
Converted to RFQ
Converted to PO
Cancelled
Closed
```

สถานะ RFQ / Quotation:

```text
Draft
Sent
Quoted
Compared
Selected
Expired
Cancelled
```

สถานะ PO:

```text
Draft
Submitted
Approved
Sent to Supplier
Partially Received
Received
Closed
Cancelled
```

สถานะ GR:

```text
Pending
Received
Partially Received
Rejected
Posted to Stock
Cancelled
```

Workflow ตัวอย่าง:

```text
BOQ / Work Order / Stock Alert
-> สร้าง PR
-> อนุมัติ PR
-> ขอราคา RFQ
-> บันทึก Quotation จาก Supplier
-> เปรียบเทียบราคา
-> เลือก Supplier
-> สร้าง PO
-> อนุมัติ PO
-> รับสินค้า GR
-> เพิ่ม Stock อัตโนมัติ
-> ผูกต้นทุนกลับไปยัง Work Order / BOQ / Project
```

Approval Matrix:

- อนุมัติตามวงเงิน
- อนุมัติตามโครงการ
- อนุมัติตามหมวดสินค้า / บริการ
- อนุมัติตามประเภทเอกสาร PR / PO / Service
- รองรับการขอแก้ไขและปฏิเสธพร้อมเหตุผล

ข้อมูล Vendor / Supplier:

- รหัสผู้ขาย
- ชื่อบริษัท
- เลขประจำตัวผู้เสียภาษี
- ที่อยู่
- ผู้ติดต่อ
- เบอร์โทร
- อีเมล
- หมวดสินค้า / บริการ
- เงื่อนไขเครดิต
- เอกสารแนบ
- สถานะ approved / blocked / inactive

รายงานจัดซื้อ:

- PR Pending Approval
- PO Pending Approval
- PO Pending Receive
- Procurement Spending by Project
- Procurement Spending by Supplier
- Estimated vs Purchased Cost
- Purchase Lead Time
- Supplier Performance
- Stock Replenishment Report

Export:

- PR PDF / DOCX / XLSX
- RFQ PDF / DOCX
- Quotation Comparison XLSX / PDF
- PO PDF / DOCX
- GR PDF / XLSX
- Procurement Summary XLSX

Database เพิ่มเติม:

```text
procurement_requests
procurement_request_items
rfqs
rfq_items
supplier_quotations
supplier_quotation_items
quotation_comparisons
purchase_orders
purchase_order_items
goods_receipts
goods_receipt_items
supplier_invoices
supplier_invoice_items
procurement_approvals
procurement_attachments
supplier_contacts
supplier_categories
```

Permission เพิ่มเติม:

```text
procurement.view
procurement.pr.create
procurement.pr.update
procurement.pr.submit
procurement.pr.approve
procurement.rfq.create
procurement.quotation.manage
procurement.comparison.view
procurement.po.create
procurement.po.approve
procurement.gr.create
procurement.invoice.manage
procurement.export
procurement.report.view
supplier.view
supplier.create
supplier.update
supplier.approve
```

## 16. Module: BOQ

BOQ ใช้ประเมินรายการงาน วัสดุ ค่าแรง และต้นทุน

ใช้สำหรับ:

- ประเมินงานซ่อม
- ประมาณการวัสดุและค่าแรง
- ทำใบเสนอราคา
- ทำรายการเบิกวัสดุ
- คุมงบประมาณงาน
- เปรียบเทียบประมาณการกับใช้จริง

ประเภท BOQ:

- BOQ จากใบแจ้งซ่อม
- BOQ จาก CM
- BOQ จาก PM
- BOQ งานโครงการพิเศษ
- BOQ งานปรับปรุง / Renovation
- BOQ งานผู้รับเหมา

สถานะ:

```text
Draft
Submitted
Approved
Rejected
Revised
Converted to Work Order
Converted to Purchase Request
Closed
```

Approval:

- ต่ำกว่า 1,000 บาท: หัวหน้าช่าง
- 1,000-10,000 บาท: ผู้จัดการโครงการ
- มากกว่า 10,000 บาท: ผู้บริหาร

Database:

```text
boqs
boq_items
boq_templates
boq_template_items
boq_approvals
boq_revisions
boq_actual_costs
```

Permission:

```text
boq.view
boq.create
boq.update
boq.submit
boq.approve
boq.reject
boq.revise
boq.export
boq.template.manage
boq.cost.view
```

## 17. Module: Utility Meter Reading

รองรับการบันทึกค่าพลังงานไฟฟ้าและน้ำประปา

ประเภทมิเตอร์:

- ไฟฟ้า
- น้ำประปา

ต่อยอด:

- ก๊าซ
- Solar
- Generator
- BTU / Chilled Water

ข้อมูลมิเตอร์:

- รหัสมิเตอร์
- ประเภทมิเตอร์
- โครงการ
- อาคาร
- ชั้น
- พื้นที่ / ห้อง / ยูนิต
- หมายเลขมิเตอร์
- ผู้ใช้งาน / เจ้าของห้อง
- สถานะ
- วันที่ติดตั้ง
- รูปมิเตอร์
- หมายเหตุ

ข้อมูลการอ่านค่า:

- รอบบิล
- วันที่อ่านค่า
- ค่าเลขมิเตอร์ก่อนหน้า
- ค่าเลขมิเตอร์ปัจจุบัน
- หน่วยที่ใช้
- รูปถ่ายหลักฐาน
- ผู้บันทึก
- หมายเหตุ

Validation:

- ค่าปัจจุบันต้องไม่น้อยกว่าค่าก่อนหน้า
- ตรวจรอบบิลซ้ำ
- ตรวจเลขมิเตอร์ที่ไม่มีในระบบ
- ตรวจหน่วยใช้สูงผิดปกติ
- ตรวจหน่วยใช้เป็น 0 หลายรอบ
- Require รูปถ่ายได้ตาม setting

Alert:

- ใช้ไฟ / น้ำสูงผิดปกติ
- ไม่มีการบันทึกรอบนี้
- ค่ามิเตอร์ลดลงผิดปกติ
- มิเตอร์ไม่เคลื่อนไหวหลายเดือน
- อ่านค่าเกินกำหนด

เชื่อมกับ Maintenance:

- น้ำใช้สูงผิดปกติ สร้าง CM ตรวจสอบน้ำรั่ว
- ไฟใช้สูงผิดปกติ สร้าง CM ตรวจสอบโหลดไฟฟ้า
- มิเตอร์ไม่เดิน สร้างใบงานตรวจมิเตอร์

Database:

```text
utility_meters
utility_meter_readings
utility_billing_periods
utility_alerts
utility_import_jobs
utility_tariffs
utility_bills
utility_bill_items
```

Permission:

```text
utility_meter.view
utility_meter.create
utility_meter.update
utility_meter.import
utility_meter.export
utility_reading.create
utility_reading.update
utility_report.view
utility_setting.manage
```

## 18. Module: EIA Monitoring

ใช้ติดตามเงื่อนไขและผลตรวจด้านสิ่งแวดล้อม

หมวด EIA:

- คุณภาพน้ำทิ้ง
- คุณภาพอากาศ
- เสียงและความสั่นสะเทือน
- ขยะและของเสีย
- ระบบบำบัดน้ำเสีย
- พื้นที่สีเขียว
- การจราจร
- ความปลอดภัยและอาชีวอนามัย
- พลังงานและน้ำ
- ข้อร้องเรียนด้านสิ่งแวดล้อม

ฟีเจอร์:

- ทะเบียนเงื่อนไข EIA
- แผนตรวจวัดรายเดือน / รายไตรมาส / รายปี
- บันทึกผลตรวจ
- แนบเอกสาร Lab / รูปภาพ / PDF
- ตั้งค่าเกณฑ์มาตรฐาน
- แจ้งเตือนใกล้ครบกำหนดตรวจ
- แจ้งเตือนเมื่อค่าตรวจเกินมาตรฐาน
- สร้าง CM อัตโนมัติเมื่อไม่ผ่านเกณฑ์
- Export รายงาน PDF / DOCX / XLSX

ข้อมูลผลตรวจ:

- วันที่ตรวจ
- รอบการตรวจ
- จุดตรวจ
- ค่าที่ตรวจวัด
- หน่วยวัด
- เกณฑ์มาตรฐาน
- ผล ผ่าน / ไม่ผ่าน
- ผู้ตรวจ
- บริษัท Lab
- เอกสารแนบ
- หมายเหตุ

Database:

```text
eia_conditions
eia_monitoring_plans
eia_monitoring_points
eia_readings
eia_attachments
eia_non_compliances
eia_corrective_actions
eia_report_templates
```

Permission:

```text
eia.view
eia.condition.manage
eia.plan.manage
eia.reading.create
eia.reading.update
eia.report.view
eia.report.export
eia.corrective_action.manage
```

## 19. Module: Daily Log Sheet

ใช้สำหรับบันทึกการตรวจเช็กรายวันของทีมอาคาร ทีมช่าง นิติ แอดมินอาคาร หรือทีมรักษาความปลอดภัย เพื่อเก็บข้อมูลประจำวัน ตรวจสอบย้อนหลัง และสร้างงานซ่อมต่อเมื่อพบความผิดปกติ

### 19.1 ประเภท Daily Log

ตัวอย่างประเภทแบบฟอร์ม:

- ตรวจเช็กงานอาคารประจำวัน
- ตรวจห้องเครื่อง
- ตรวจระบบไฟฟ้า
- ตรวจระบบประปา
- ตรวจระบบ FA / Fire Alarm
- ตรวจ Fire Pump
- ตรวจ Generator
- ตรวจลิฟต์เบื้องต้น
- ตรวจ CCTV / Access Control
- ตรวจพื้นที่ส่วนกลาง
- ตรวจความสะอาด
- ตรวจความปลอดภัย
- ตรวจรอบ รปภ.
- บันทึกเหตุการณ์ประจำวัน

### 19.2 Log Sheet Template

ระบบควรมี template สำหรับแบบฟอร์มตรวจเช็ก โดยแต่ละ template กำหนดรายการตรวจได้เอง

ข้อมูล template:

- ชื่อ template
- ประเภท log
- โครงการ / อาคารที่ใช้
- รอบการตรวจ รายวัน / รายกะ / รายสัปดาห์
- ผู้รับผิดชอบ
- รายการ checklist
- ประเภทคำตอบ เช่น ผ่าน/ไม่ผ่าน, ใช่/ไม่ใช่, ตัวเลข, ข้อความ, รูปภาพ
- กำหนดว่าข้อใดต้องแนบรูป
- กำหนดว่าข้อใดถ้าไม่ผ่านต้องสร้าง CM
- สถานะ active / inactive

ตัวอย่าง checklist:

- ตรวจแรงดันน้ำ
- ตรวจระดับน้ำถังเก็บน้ำ
- ตรวจสถานะปั๊มน้ำ
- ตรวจสถานะตู้ Fire Alarm
- ตรวจไฟ Emergency Light
- ตรวจพื้นที่ส่วนกลาง
- ตรวจความผิดปกติของกลิ่น เสียง น้ำรั่ว หรือไฟฟ้า

### 19.3 การบันทึกประจำวัน

ข้อมูลการบันทึก:

- วันที่ตรวจ
- รอบ / กะ
- โครงการ
- อาคาร / ชั้น / พื้นที่
- Template ที่ใช้
- ผู้บันทึก
- เวลาเริ่มตรวจ
- เวลาสิ้นสุด
- ผลรวม ผ่าน / พบข้อผิดปกติ / รอแก้ไข
- หมายเหตุ
- รูปภาพ / เอกสารแนบ
- ลายเซ็นผู้ตรวจ ถ้าต้องการ

ควรรองรับ mobile responsive เพื่อให้ช่างหรือเจ้าหน้าที่เดินตรวจและบันทึกจากมือถือได้

### 19.4 Exception และ Auto CM

เมื่อ checklist มีผลไม่ผ่าน ระบบควรทำได้:

- ให้กรอกหมายเหตุบังคับ
- แนบรูปภาพบังคับตาม setting
- สร้าง CM Work Order อัตโนมัติ
- ผูก CM กับ equipment ถ้ารายการตรวจเชื่อมกับ equipment
- แจ้งเตือน supervisor
- แสดงใน dashboard ว่ามีรายการตรวจไม่ผ่าน

### 19.5 Daily Log Report

รายงานที่ควรมี:

- Daily Log Summary
- รายงานการตรวจประจำวัน
- รายงานรายการไม่ผ่าน
- รายงานการตรวจตามกะ
- รายงานผู้ตรวจ
- รายงานพื้นที่ที่พบปัญหาบ่อย
- Export PDF / DOCX / XLSX / CSV

Database:

```text
daily_log_templates
daily_log_template_items
daily_logs
daily_log_items
daily_log_attachments
daily_log_exceptions
daily_log_schedules
```

Permission:

```text
daily_log.view
daily_log.create
daily_log.update
daily_log.submit
daily_log.approve
daily_log.export
daily_log.template.manage
daily_log.schedule.manage
```

เชื่อมกับระบบอื่น:

- Equipment: ผูก checklist กับอุปกรณ์
- PM/CM: สร้าง CM อัตโนมัติเมื่อพบความผิดปกติ
- Dashboard: แสดง log ที่ยังไม่ส่งและรายการไม่ผ่าน
- Reporting: รวมผลใน Weekly / Monthly Operation Report
- Export: ออกรายงาน Daily Log เป็น PDF / DOCX / XLSX
- Audit Log: เก็บประวัติการแก้ไขและส่งรายงาน

## 20. Module: Export และ Document Template

### 20.1 Export Format

รองรับ:

- XLSX
- CSV
- PDF
- DOCX
- DOC หรือ format เอกสารอื่นในอนาคตตาม library ที่รองรับ

XLSX / CSV เหมาะกับ:

- รายการใบแจ้งซ่อม
- รายงาน SLA
- รายงาน PM / CM / BM
- รายงาน Stock
- รายงาน BOQ
- รายงาน Utility
- รายงาน EIA
- รายงานผู้ใช้งาน

DOCX / PDF เหมาะกับ:

- ใบแจ้งซ่อม
- ใบสรุปการซ่อม
- ใบส่งมอบงาน
- ใบรับรองงานเสร็จ
- รายงานประจำเดือน
- รายงานผู้บริหาร
- รายงาน EIA
- รายงาน PM / CM / BM

### 20.2 Template Variables

ตัวอย่างตัวแปร:

```text
{{ticket_no}}
{{project_name}}
{{unit_no}}
{{requester_name}}
{{category}}
{{description}}
{{technician_name}}
{{created_at}}
{{completed_at}}
{{sla_status}}
{{summary}}
```

### 20.3 Export Job

ควรใช้ background job สำหรับ export ขนาดใหญ่

Database:

```text
export_jobs
document_templates
generated_documents
```

เก็บข้อมูล:

- ใครสั่ง export
- export ประเภทอะไร
- filter ที่ใช้
- สถานะ generating / completed / failed
- path ไฟล์
- วันหมดอายุไฟล์
- audit log

Permission:

```text
export.ticket
export.report
export.user
export.document_template.manage
document.download
```

## 21. Module: Reporting & Planning

เป็นศูนย์กลางเอกสารรายงานและแผนงาน

เอกสารที่รองรับ:

- แผน PM รายเดือน / รายปี
- แผน CM
- แผน BM / Breakdown Response
- แผนตรวจระบบอาคาร
- แผนตรวจ EIA
- แผนตรวจเช็กรายวัน
- แผนใช้พลังงานไฟฟ้า / น้ำประปา
- รายงาน SLA
- รายงาน PM Compliance
- รายงาน CM
- รายงาน BM / Breakdown
- รายงาน Equipment Lifecycle
- แผนเปลี่ยนทดแทนอุปกรณ์
- รายงาน Stock
- รายงาน Procurement
- รายงาน BOQ
- รายงาน EIA
- รายงาน Daily Log
- รายงาน Utility
- รายงานสรุปผู้บริหาร

ฟีเจอร์:

- สร้างแผนงาน
- กำหนดช่วงเวลา
- กำหนดผู้รับผิดชอบ
- ผูกกับ PM / CM / BM / Equipment / EIA / Utility / Stock / Procurement / BOQ
- ผูกกับ Daily Log Sheet
- แนบเอกสาร
- ตั้งรอบรายงาน
- อนุมัติแผนงาน
- ติดตามสถานะตามแผน
- Export XLSX / DOCX / PDF / CSV

Planning Status:

```text
Draft
Submitted
Approved
In Progress
Completed
Delayed
Cancelled
Revised
```

Database:

```text
planning_documents
planning_items
report_templates
generated_reports
report_schedules
report_approvals
```

Permission:

```text
planning.view
planning.create
planning.update
planning.approve
planning.export
report.view
report.generate
report.schedule
report.export
report_template.manage
```

## 22. Module: Weekly / Monthly Operation Report

รายงานการปฏิบัติงานรายสัปดาห์และรายเดือน

ประเภทรายงาน:

- Weekly Operation Report
- Monthly Operation Report
- Weekly Maintenance Report
- Monthly Maintenance Report
- Technician Performance Report
- Project Operation Summary
- Executive Monthly Summary

ข้อมูลในรายงาน:

- ช่วงเวลารายงาน
- โครงการ / อาคาร
- จำนวนใบงานทั้งหมด
- งานแจ้งซ่อมใหม่
- งาน PM ตามแผน
- งาน CM
- งาน BM / Breakdown
- Downtime จาก Breakdown
- งานเสร็จแล้ว
- งานค้าง
- งานเกิน SLA
- งานหยุดอยู่
- งานรออะไหล่
- งานรออนุมัติ
- งานแยกตามหมวด
- งานแยกตาม priority
- งานแยกตามช่าง
- Daily Log ที่ส่งครบ
- Daily Log ที่ยังไม่ส่ง
- รายการตรวจประจำวันที่ไม่ผ่าน

สรุป SLA:

- SLA Compliance %
- จำนวนงานทำทัน SLA
- จำนวนงานเกิน SLA
- เวลาเฉลี่ยรับเรื่อง
- เวลาเฉลี่ยปิดงาน
- Top SLA Breach Reasons

สรุป PM / CM / BM:

- PM Plan ทั้งหมด
- PM Completed
- PM Overdue
- PM Compliance %
- CM Created
- CM Completed
- CM Pending
- CM จาก PM Failed
- BM Created
- BM Restored
- BM Pending
- Downtime รวม
- MTTR / MTBF
- Top Breakdown Root Cause

สรุป Equipment Lifecycle:

- อุปกรณ์ใกล้หมดอายุ
- อุปกรณ์เสี่ยงสูง
- อุปกรณ์หมดประกัน
- ค่าใช้จ่ายซ่อมสะสมสูง
- รายการแนะนำให้เปลี่ยนทดแทน
- แผนเปลี่ยนทดแทนที่รออนุมัติ

สรุป Stock / Cost / BOQ:

- อะไหล่ที่ใช้
- มูลค่าอะไหล่
- PR / PO รออนุมัติ
- PO รอรับสินค้า
- มูลค่าจัดซื้อ
- BOQ รออนุมัติ
- BOQ อนุมัติแล้ว
- Estimated vs Actual Cost
- ค่าใช้จ่ายตามหมวดงาน

สรุป Utility / EIA:

- การใช้ไฟฟ้า
- การใช้น้ำประปา
- ค่าผิดปกติที่พบ
- EIA Monitoring Completed
- EIA Non-compliance
- Corrective Action Status

สรุป Daily Log:

- จำนวน Log Sheet ที่ต้องส่ง
- จำนวน Log Sheet ที่ส่งแล้ว
- Completion %
- จำนวนรายการผิดปกติ
- CM ที่สร้างจาก Daily Log
- พื้นที่ / ระบบที่พบปัญหาบ่อย

Report Status:

```text
Draft
Generated
Submitted
Approved
Rejected
Published
Archived
```

Approval Flow:

- ผู้จัดทำรายงาน
- ส่งตรวจ
- หัวหน้างานตรวจ
- ผู้จัดการอนุมัติ
- เผยแพร่ / Export / ส่งอีเมล

Database:

```text
operation_reports
operation_report_sections
operation_report_metrics
operation_report_attachments
operation_report_approvals
report_recipients
```

Permission:

```text
operation_report.view
operation_report.generate
operation_report.create
operation_report.update
operation_report.submit
operation_report.approve
operation_report.export
operation_report.schedule
```

## 23. Notification

ช่องทางแจ้งเตือน:

- In-app notification
- Email
- LINE Messaging API
- SMS ถ้าต้องการ
- Push notification ถ้าทำ mobile app

เหตุการณ์ที่ควรแจ้งเตือน:

- มีใบแจ้งซ่อมใหม่
- มี Breakdown ใหม่
- Breakdown ของอุปกรณ์ critical
- งานถูกมอบหมาย
- งานใกล้เกิน SLA
- งานเกิน SLA
- ช่างเปลี่ยนสถานะ
- งานเสร็จแล้วรอยืนยัน
- มีคอมเมนต์ใหม่
- ใบงานถูก pause / resume
- งานรออะไหล่
- Stock ต่ำกว่าขั้นต่ำ
- PM ใกล้ครบกำหนด
- อุปกรณ์ใกล้หมดอายุใช้งาน
- อุปกรณ์เสี่ยงสูงควรวางแผนเปลี่ยน
- อุปกรณ์หมดประกัน
- EIA ไม่ผ่านเกณฑ์
- Utility usage ผิดปกติ
- Daily Log ยังไม่ส่ง
- Daily Log พบรายการไม่ผ่าน
- PR / PO รออนุมัติ
- PO รอรับสินค้า
- รับสินค้าแล้วและพร้อมเพิ่ม stock
- Report รออนุมัติ

Database:

```text
notifications
notification_settings
```

## 24. Audit Log

ระบบต้องบันทึก audit log สำหรับ action สำคัญ:

- Login / Logout
- สร้าง / แก้ไข / ลบ user
- เปลี่ยน role / permission
- สร้าง / แก้ไข / ปิดใบงาน
- สร้าง / restore / ปิด BM และบันทึก root cause
- Assign งาน
- Pause / Resume
- เปลี่ยน SLA policy
- เปลี่ยน lifecycle policy / useful life ของอุปกรณ์
- สร้าง / แก้ไขแผนเปลี่ยนทดแทนอุปกรณ์
- Import / Export
- อนุมัติ BOQ
- ปรับ stock
- สร้าง / อนุมัติ / แก้ไขเอกสารจัดซื้อ
- รับสินค้าเข้าคลังจาก GR
- สร้าง / แก้ไข / ส่ง Daily Log
- แก้ไข report / planning

Database:

```text
audit_logs
```

## 25. Core Database Overview

รายการตารางหลักทั้งหมดในภาพรวม:

```text
users
roles
permissions
role_permissions
projects
buildings
units

tickets
ticket_categories
ticket_priorities
ticket_statuses
ticket_assignments
ticket_comments
ticket_attachments
ticket_requester_policies

work_orders
work_order_pauses
work_order_checklist_results

sla_policies
sla_logs
work_calendars
holidays
technician_schedules

equipments
equipment_categories
equipment_locations
equipment_maintenance_history
equipment_import_jobs
equipment_lifecycle_profiles
equipment_lifecycle_scores
equipment_replacement_plans

pm_plans
pm_plan_equipments
pm_checklists
pm_checklist_items
cm_links
breakdown_events
breakdown_root_causes

inventory_items
inventory_categories
warehouses
stock_balances
stock_movements
stock_adjustments
stock_transfers
stock_transfer_items
work_order_parts
purchase_requests
suppliers
procurement_requests
procurement_request_items
rfqs
rfq_items
supplier_quotations
supplier_quotation_items
quotation_comparisons
purchase_orders
purchase_order_items
goods_receipts
goods_receipt_items
supplier_invoices
supplier_invoice_items
procurement_approvals
procurement_attachments
supplier_contacts
supplier_categories

boqs
boq_items
boq_templates
boq_template_items
boq_approvals
boq_revisions
boq_actual_costs

utility_meters
utility_meter_readings
utility_billing_periods
utility_alerts
utility_import_jobs
utility_tariffs
utility_bills
utility_bill_items

eia_conditions
eia_monitoring_plans
eia_monitoring_points
eia_readings
eia_attachments
eia_non_compliances
eia_corrective_actions
eia_report_templates

daily_log_templates
daily_log_template_items
daily_logs
daily_log_items
daily_log_attachments
daily_log_exceptions
daily_log_schedules

export_jobs
document_templates
generated_documents
form_definitions
form_fields
form_versions
form_permissions
document_number_sequences
document_template_versions
document_template_variables
document_exports
document_export_files
document_approvals
document_revisions

planning_documents
planning_items
report_templates
generated_reports
report_schedules
report_approvals

operation_reports
operation_report_sections
operation_report_metrics
operation_report_attachments
operation_report_approvals
report_recipients

notifications
notification_settings
audit_logs
```

## 26. Page / Screen List

หน้าหลัก:

- Login
- Dashboard
- Create Ticket
- Ticket List
- Ticket Detail
- Assignment Board
- PM Plan
- PM Work Orders
- CM Work Orders
- BM / Breakdown Work Orders
- Breakdown Reports
- Equipment List
- Equipment Detail
- Equipment Lifecycle
- Replacement Plan
- Stock Items
- Warehouse
- Stock Movement
- Purchase Requests
- RFQ / Quotations
- Quotation Comparison
- Purchase Orders
- Goods Receipts
- Supplier Invoices
- Suppliers
- BOQ List
- BOQ Detail
- Utility Meter List
- Meter Reading
- EIA Conditions
- EIA Monitoring
- Daily Log Sheet
- Daily Log Templates
- Daily Log Reports
- Reporting & Planning
- Weekly / Monthly Reports
- Export Jobs
- Document Templates
- Form Definitions
- Document Number Settings
- Template Variables
- User Management
- Role & Permission
- SLA Settings
- Work Calendar / Holiday
- Notification Settings
- Audit Logs
- System Settings

## 27. API Overview

ตัวอย่าง endpoint:

```text
POST /auth/login
POST /auth/logout
GET /me

GET /dashboard/summary
GET /dashboard/sla
GET /dashboard/tickets-trend

GET /tickets
POST /tickets
GET /tickets/:id
PATCH /tickets/:id
POST /tickets/:id/assign
POST /tickets/:id/close

POST /work-orders/:id/pause
POST /work-orders/:id/resume

GET /equipments
POST /equipments
POST /equipments/import
GET /equipments/:id/history
GET /equipments/:id/lifecycle
POST /equipments/:id/lifecycle/recalculate
GET /equipment-lifecycle/high-risk
GET /equipment-replacement-plans
POST /equipment-replacement-plans

GET /pm-plans
POST /pm-plans
POST /pm-plans/:id/generate
GET /breakdowns
POST /breakdowns
GET /breakdowns/:id
PATCH /breakdowns/:id
POST /breakdowns/:id/restore
POST /breakdowns/:id/close

GET /stock/items
POST /stock/items
POST /stock/receive
POST /stock/issue
POST /stock/return
POST /stock/transfer

GET /procurement/requests
POST /procurement/requests
POST /procurement/requests/:id/submit
POST /procurement/requests/:id/approve
GET /procurement/rfqs
POST /procurement/rfqs
GET /procurement/quotations
POST /procurement/quotations
GET /procurement/purchase-orders
POST /procurement/purchase-orders
POST /procurement/purchase-orders/:id/approve
GET /procurement/goods-receipts
POST /procurement/goods-receipts
GET /suppliers
POST /suppliers

GET /boqs
POST /boqs
POST /boqs/:id/submit
POST /boqs/:id/approve
POST /boqs/:id/reject

GET /utility/meters
POST /utility/meters
POST /utility/readings
POST /utility/import

GET /eia/conditions
POST /eia/conditions
POST /eia/readings

GET /daily-logs
POST /daily-logs
GET /daily-logs/:id
PATCH /daily-logs/:id
POST /daily-logs/:id/submit
POST /daily-logs/:id/approve
GET /daily-log-templates
POST /daily-log-templates

GET /reports
POST /reports/generate
POST /reports/schedule

GET /operation-reports
POST /operation-reports/generate
POST /operation-reports/:id/submit
POST /operation-reports/:id/approve

POST /exports
GET /exports/:id
GET /documents/:id/download
GET /form-definitions
POST /form-definitions
PATCH /form-definitions/:id
GET /document-templates
POST /document-templates
GET /document-number-sequences
POST /document-number-sequences
```

## 28. Form & Document Catalog

section นี้เป็นแบบออกแบบฟอร์มและเอกสารกลางของระบบ เพื่อใช้เป็นรายการตรวจสอบก่อน implement จริง โดยยังไม่ได้สร้างไฟล์ template จริง เช่น `.docx`, `.xlsx`, `.pdf` หรือ wireframe รายหน้าจอ แต่กำหนดชื่อฟอร์ม จุดประสงค์ field สำคัญ workflow export format และมาตรฐานเอกสารไว้แล้ว

### 28.1 หลักการออกแบบฟอร์ม

ทุกฟอร์มควรออกแบบให้มีโครงสร้างเดียวกันเพื่อให้ผู้ใช้เรียนรู้ง่าย และเพื่อให้ export, audit log, approval และค้นหาข้อมูลทำงานร่วมกันได้

ส่วนมาตรฐานของทุกฟอร์ม:

- Header: เลขที่เอกสาร, โครงการ, อาคาร/พื้นที่, วันที่สร้าง, ผู้สร้าง, สถานะ
- Main Information: ข้อมูลหลักตามประเภทฟอร์ม
- Detail Items: รายการย่อย เช่น checklist, line items, อะไหล่, รายการ BOQ
- Assignment: ผู้รับผิดชอบ, ทีม, vendor หรือ approver
- Attachment: รูปภาพ, PDF, DOCX, XLSX, วิดีโอ หรือเอกสารอ้างอิง
- Workflow: สถานะ, วันที่ส่ง, วันที่อนุมัติ, วันที่ปิด
- Comment / Note: หมายเหตุและการสื่อสารระหว่างทีม
- Audit Trail: ใครทำอะไร เมื่อไหร่ ก่อน/หลังเปลี่ยนค่าอะไร
- Export: PDF, DOCX, XLSX, CSV ตามประเภทเอกสาร

ประเภท input ที่ควรรองรับ:

- Text, textarea, rich text แบบจำกัด
- Number, currency, percentage
- Date, datetime, time range
- Select, multi-select, lookup
- Checkbox, toggle, radio
- File upload, image upload
- Signature
- QR / barcode scan
- Checklist item
- Table line items
- Auto-calculated field
- Read-only system field

### 28.2 เลขที่เอกสาร (Document Number)

ทุกฟอร์มที่เป็นเอกสารทางการควรมี running number แยกตาม module, project และปี

รูปแบบเลขที่แนะนำ:

```text
TICKET-{PROJECT_CODE}-{YYYY}-{000001}
WO-{PROJECT_CODE}-{YYYY}-{000001}
PM-{PROJECT_CODE}-{YYYYMM}-{000001}
CM-{PROJECT_CODE}-{YYYYMM}-{000001}
BM-{PROJECT_CODE}-{YYYYMM}-{000001}
DF-{PROJECT_CODE}-{YYYY}-{000001}
WC-{PROJECT_CODE}-{YYYY}-{000001}
EQ-{PROJECT_CODE}-{000001}
PR-{PROJECT_CODE}-{YYYY}-{000001}
RFQ-{PROJECT_CODE}-{YYYY}-{000001}
PO-{PROJECT_CODE}-{YYYY}-{000001}
GR-{PROJECT_CODE}-{YYYY}-{000001}
BOQ-{PROJECT_CODE}-{YYYY}-{000001}
DL-{PROJECT_CODE}-{YYYYMMDD}-{0001}
EIA-{PROJECT_CODE}-{YYYYMM}-{000001}
UTL-{PROJECT_CODE}-{YYYYMM}-{000001}
RPT-W-{PROJECT_CODE}-{YYYY}-{WW}
RPT-M-{PROJECT_CODE}-{YYYYMM}
```

ข้อกำหนด:

- เลขที่เอกสารต้องไม่ซ้ำ
- ต้อง reserve เลขเมื่อ submit หรือเมื่อสร้าง draft ตาม policy
- กรณียกเลิก ห้ามนำเลขเดิมกลับมาใช้
- ต้องมี prefix แยกตามประเภทเอกสาร
- ต้องรองรับ project code และ fiscal year ในอนาคต

### 28.3 Workflow มาตรฐาน

Workflow กลาง:

```text
Draft
Submitted
Reviewed
Approved
Rejected
Revised
In Progress
Completed
Closed
Cancelled
```

กฎทั่วไป:

- Draft แก้ไขได้โดยผู้สร้างหรือ role ที่ได้รับสิทธิ์
- Submitted แก้ไขข้อมูลหลักไม่ได้ ยกเว้นผู้มีสิทธิ์ revise
- Approved ต้องมีผู้อนุมัติและ timestamp
- Rejected ต้องบันทึกเหตุผล
- Revised ต้องเก็บ revision history
- Closed แก้ไขไม่ได้ ยกเว้น reopen โดยผู้มีสิทธิ์
- Cancelled ต้องบันทึกเหตุผล

### 28.4 ฟอร์มงานแจ้งซ่อมและใบงาน

#### 28.4.1 Repair Request Form

ใช้สำหรับแจ้งซ่อมทั่วไป

Required fields:

- Project
- Location: อาคาร / ชั้น / ห้อง / พื้นที่
- Requester
- Contact
- Category
- Priority
- Description
- Preferred access time ถ้ามี

Optional fields:

- Equipment
- Attachments
- Photo / video attachments
- Related ticket
- Tenant / resident information

Workflow:

```text
Draft -> Submitted -> Acknowledged -> Assigned -> In Progress -> Completed -> Confirmed -> Closed
```

Export:

- ใบแจ้งซ่อม PDF
- ใบแจ้งซ่อม DOCX
- รายการ ticket XLSX / CSV

#### 28.4.2 Work Order Form

ใช้เป็นใบงานสำหรับช่างหรือทีมซ่อม

Required fields:

- Work order no.
- Reference ticket / PM / CM / BM
- Assigned technician
- Work type
- SLA due date
- Work description
- Status

Line items:

- Task checklist
- Parts used
- Labor hours
- Photos before / after

Export:

- Work Order PDF
- Service Completion PDF

#### 28.4.3 Pause / Resume Form

ใช้หยุดใบงานและเริ่มทำงานต่อ

Required fields:

- Work order
- Pause reason
- Pause note
- Affects SLA true/false
- Paused by
- Paused at

Resume required fields:

- Resume note
- Resumed by
- Resumed at

Export:

- Pause history XLSX
- SLA exclusion report PDF / XLSX

### 28.5 ฟอร์ม Defect & Warranty Claim

#### 28.5.1 Defect Claim Form

ใช้แจ้ง defect งานก่อสร้าง งานส่งมอบ หรือพื้นที่ส่วนกลาง

Required fields:

- Claim no.
- Project
- Location
- Defect category
- Description
- Found date
- Reporter
- Photo before
- Responsible internal owner

Warranty fields:

- Vendor / contractor
- Contract / PO reference
- Warranty start date
- Warranty end date
- Warranty status

Workflow:

```text
Draft -> Submitted -> Verified -> Claim Sent -> Vendor Acknowledged -> Scheduled -> In Progress -> Pending Inspection -> Accepted -> Closed
```

Export:

- หนังสือแจ้ง defect PDF / DOCX
- Defect Claim Report XLSX

#### 28.5.2 Warranty Claim Form

ใช้เคลมงานหรืออุปกรณ์ที่อยู่ในประกัน

Required fields:

- Warranty claim no.
- Equipment / area
- Vendor / supplier
- Warranty reference
- Failure description
- Claim amount ถ้ามี
- Evidence attachments

Export:

- Warranty Claim Letter PDF / DOCX
- Warranty Claim Summary XLSX

#### 28.5.3 Defect Inspection Form

ใช้ตรวจรับงานแก้ defect

Required fields:

- Claim reference
- Inspection date
- Inspector
- Result: accepted / rejected
- Note
- Photo after

ถ้าผลไม่ผ่าน:

- ต้องระบุ reason
- สร้าง rework record
- แจ้ง vendor

Export:

- ใบตรวจรับงาน defect PDF

### 28.6 ฟอร์ม PM / CM / BM

#### 28.6.1 PM Plan Form

Required fields:

- Plan name
- Project
- Equipment category / equipment list
- Frequency
- Start date
- Responsible team
- Checklist template
- SLA / due rule

Export:

- PM Plan PDF
- PM Schedule XLSX

#### 28.6.2 PM Checklist Form

Required fields:

- PM work order
- Equipment
- Checklist result
- Inspector
- Inspection date

Checklist result types:

- Pass / Fail / N/A
- Numeric reading
- Text note
- Photo required

ถ้ามี fail:

- สร้าง CM ได้
- แจ้ง supervisor
- แนบผลตรวจเข้าประวัติ equipment

Export:

- PM Checklist PDF
- PM Result XLSX

#### 28.6.3 CM Work Order Form

Required fields:

- CM no.
- Source: ticket / PM failed / manual / utility / EIA / daily log
- Problem description
- Equipment ถ้ามี
- Assigned technician
- Priority
- Due date

Export:

- CM Work Order PDF
- CM Summary XLSX

#### 28.6.4 Breakdown Report Form

Required fields:

- BM no.
- Equipment
- Breakdown at
- Reported at
- Impact area
- Symptom
- Priority
- Assigned technician

Required before close:

- Restored at
- Downtime
- Root cause
- Corrective action
- Parts used
- Photo after

Export:

- Breakdown Report PDF
- Downtime Report XLSX

### 28.7 ฟอร์ม Equipment และ Lifecycle

#### 28.7.1 Equipment Master Form

Required fields:

- Equipment code
- Equipment name
- Category
- Project
- Location
- Status

Optional but recommended:

- Brand
- Model
- Serial no.
- Install date
- Warranty expire date
- Useful life year
- Criticality
- QR / barcode

Export:

- Equipment Register XLSX
- Equipment Detail PDF

#### 28.7.2 Lifecycle Assessment Form

Required fields:

- Equipment
- Current age
- Useful life
- Maintenance cost
- Failure count
- Downtime
- Risk score
- Recommendation

Export:

- Lifecycle Assessment PDF
- Replacement Plan XLSX

### 28.8 ฟอร์ม Stock และ Inventory

#### 28.8.1 Stock Item Form

Required fields:

- Item code
- Item name
- Category
- Unit
- Min stock
- Status

Optional fields:

- Brand
- Model
- Supplier
- Unit cost
- Barcode
- Photo

#### 28.8.2 Stock Receive Form

Required fields:

- Receive no.
- Warehouse
- Received date
- Received by
- Source: manual / PO / adjustment
- Item list

Line item fields:

- Item
- Quantity
- Unit cost
- Lot / serial ถ้ามี

Export:

- ใบรับเข้า stock PDF
- Stock Receive XLSX

#### 28.8.3 Stock Issue Form

Required fields:

- Issue no.
- Warehouse
- Work order / reference
- Requested by
- Issued by
- Item list

Export:

- ใบเบิกอะไหล่ PDF
- Stock Usage XLSX

#### 28.8.4 Stock Transfer Form

Required fields:

- Transfer no.
- From warehouse
- To warehouse
- Requested by
- Item list

Workflow:

```text
Draft -> Submitted -> Approved -> In Transit -> Received -> Closed
```

### 28.9 ฟอร์ม Procurement

#### 28.9.1 Purchase Request Form

Required fields:

- PR no.
- Project
- Requester
- Request date
- Request type: purchase / service
- Reason
- Required date
- Item/service list
- Budget / estimated amount

Line item fields:

- Item / service description
- Quantity
- Unit
- Estimated unit cost
- Reference work order / BOQ

Workflow:

```text
Draft -> Submitted -> Approved -> Converted to RFQ/PO -> Closed
```

Export:

- PR PDF / DOCX
- PR List XLSX

#### 28.9.2 RFQ Form

Required fields:

- RFQ no.
- PR reference
- Supplier list
- Due date
- Item/service list
- Terms and conditions

Export:

- RFQ PDF / DOCX

#### 28.9.3 Supplier Quotation Form

Required fields:

- Supplier
- RFQ reference
- Quotation no.
- Quotation date
- Valid until
- Item price list
- Attachment

Export:

- Quotation Comparison XLSX

#### 28.9.4 Purchase Order Form

Required fields:

- PO no.
- Supplier
- Project
- PR / RFQ reference
- Item/service list
- Total amount
- Payment terms
- Delivery date
- Approver

Workflow:

```text
Draft -> Submitted -> Approved -> Sent to Supplier -> Partially Received -> Received -> Closed
```

Export:

- PO PDF / DOCX

#### 28.9.5 Goods Receipt Form

Required fields:

- GR no.
- PO reference
- Supplier
- Received date
- Received by
- Item received list
- Inspection result

ถ้ารับไม่ครบ:

- บันทึก partial receive
- เหตุผลของรายการขาด
- กำหนด follow-up date

Export:

- GR PDF
- Goods Receipt XLSX

### 28.10 ฟอร์ม BOQ

Required fields:

- BOQ no.
- Project
- Reference work order / defect / BM / CM
- Prepared by
- BOQ date
- Status

Line item fields:

- Work category
- Description
- Item / material
- Quantity
- Unit
- Unit cost
- Labor cost
- Total cost
- Source: stock / supplier / manual

Workflow:

```text
Draft -> Submitted -> Approved -> Converted to PR/Work Order -> Closed
```

Export:

- BOQ XLSX
- BOQ PDF
- BOQ Summary DOCX

### 28.11 ฟอร์ม Utility

#### 28.11.1 Meter Master Form

Required fields:

- Meter code
- Meter type: electricity / water
- Project
- Location / unit
- Meter no.
- Status

#### 28.11.2 Meter Reading Form

Required fields:

- Billing period
- Meter
- Previous reading
- Current reading
- Reading date
- Reader

Validation:

- Current reading ต้องไม่น้อยกว่า previous reading
- Period ต้องไม่ซ้ำ
- ถ้า usage สูงผิดปกติ ต้องให้ใส่ note

Export:

- Meter Reading XLSX
- Utility Usage Report PDF

### 28.12 ฟอร์ม EIA

#### 28.12.1 EIA Condition Form

Required fields:

- Condition code
- Project
- Category
- Requirement detail
- Monitoring frequency
- Standard limit
- Responsible owner

#### 28.12.2 EIA Monitoring Result Form

Required fields:

- Monitoring plan
- Monitoring point
- Reading date
- Parameter
- Value
- Unit
- Standard limit
- Result: pass / fail
- Attachment

ถ้าผลไม่ผ่าน:

- สร้าง non-compliance
- สร้าง corrective action / CM
- แจ้งผู้รับผิดชอบ

Export:

- EIA Monitoring PDF / XLSX
- EIA Monthly / Quarterly Report DOCX

### 28.13 ฟอร์ม Daily Log Sheet

Required fields:

- Log date
- Shift / round
- Project
- Area
- Template
- Inspector
- Start time
- End time

Checklist item fields:

- Check item
- Result
- Numeric value ถ้ามี
- Note
- Photo

ถ้าพบความผิดปกติ:

- บังคับ note
- บังคับ photo ตาม setting
- สร้าง CM ได้

Export:

- Daily Log PDF
- Daily Log Summary XLSX

### 28.14 ฟอร์มรายงาน

#### 28.14.1 Weekly Operation Report

Sections:

- Executive summary
- Ticket summary
- SLA summary
- PM / CM / BM summary
- Breakdown / downtime
- Defect / warranty claim
- Stock / procurement
- BOQ / cost
- Utility
- EIA
- Daily log
- Issues and action plan

Export:

- PDF
- DOCX
- XLSX raw data

#### 28.14.2 Monthly Operation Report

Sections:

- Executive summary
- KPI dashboard
- SLA compliance
- PM compliance
- CM / BM / breakdown analysis
- Equipment lifecycle and replacement plan
- Defect / warranty claim aging
- Stock value and usage
- Procurement spending
- BOQ estimated vs actual
- Utility trend
- EIA compliance
- Risk and recommendation

Export:

- PDF
- DOCX
- XLSX

### 28.15 Document Template Variables

ตัวแปรกลาง:

```text
{{document_no}}
{{document_date}}
{{project_name}}
{{building_name}}
{{area_name}}
{{created_by}}
{{status}}
{{approved_by}}
{{approved_at}}
{{printed_at}}
```

ตัวแปรใบงาน:

```text
{{ticket_no}}
{{work_order_no}}
{{requester_name}}
{{category}}
{{priority}}
{{description}}
{{assigned_to}}
{{sla_due_at}}
{{completed_at}}
{{closed_at}}
```

ตัวแปร Defect / Warranty:

```text
{{claim_no}}
{{defect_category}}
{{vendor_name}}
{{contract_no}}
{{warranty_start_date}}
{{warranty_end_date}}
{{claim_status}}
{{inspection_result}}
```

ตัวแปร Procurement:

```text
{{pr_no}}
{{rfq_no}}
{{po_no}}
{{gr_no}}
{{supplier_name}}
{{total_amount}}
{{payment_terms}}
{{delivery_date}}
```

ตัวแปรรายงาน:

```text
{{report_period}}
{{total_tickets}}
{{sla_compliance_percent}}
{{pm_compliance_percent}}
{{total_breakdown_count}}
{{total_downtime_hours}}
{{summary_text}}
```

### 28.16 Export Layout Standard

PDF / DOCX:

- Header มีโลโก้ ชื่อโครงการ ชื่อเอกสาร เลขที่เอกสาร
- Footer มีเลขหน้า วันที่พิมพ์ และผู้พิมพ์
- แสดงสถานะเอกสารชัดเจน เช่น Draft / Approved / Cancelled
- แสดงลายเซ็นหรือชื่อผู้อนุมัติ
- แนบรูปภาพแบบ thumbnail และ link ไปไฟล์เต็มถ้ามี
- เอกสารทางการควรมี revision no.

XLSX:

- Sheet 1: Summary
- Sheet 2: Data
- Sheet 3: Filters / Criteria ถ้ามี
- Header row ต้อง freeze pane
- วันที่ใช้ format `YYYY-MM-DD`
- เงินใช้ format currency
- ค่า status ใช้ข้อความเดียวกับระบบ

CSV:

- ใช้ UTF-8
- Header เป็น snake_case
- เหมาะสำหรับ raw data และ import/export ระบบอื่น

### 28.17 Import Template Standard

ทุก import template ควรมี:

- Sheet `instructions`
- Sheet `data`
- Sheet `master_reference` ถ้าจำเป็น
- Required columns ระบุด้วย `*`
- ตัวอย่างข้อมูล 2-3 แถว
- Data validation สำหรับ category/status/project ถ้าทำได้

Import ต้องรองรับ:

- Preview ก่อน import
- Validate รายแถว
- แสดง error message ชัดเจน
- Download error file
- Import log
- Rollback เฉพาะ batch ถ้าจำเป็น

### 28.18 Permission ต่อฟอร์ม

ทุกฟอร์มควรแยก permission อย่างน้อย:

```text
{module}.view
{module}.create
{module}.update
{module}.submit
{module}.approve
{module}.reject
{module}.close
{module}.cancel
{module}.export
```

กรณีเอกสารสำคัญ เช่น PO, GR, BOQ, Warranty Claim ต้องมี:

```text
{module}.override
{module}.reopen
{module}.view_cost
{module}.manage_template
```

### 28.19 Database สำหรับ Form / Document

ตารางที่ควรมีเพื่อรองรับฟอร์มและ template:

```text
form_definitions
form_fields
form_versions
form_permissions
document_number_sequences
document_template_versions
document_template_variables
document_exports
document_export_files
document_approvals
document_revisions
```

หมายเหตุ:

- ถ้าเลือกทำฟอร์มแบบ fixed schema ทั้งหมด อาจไม่ต้องมี `form_definitions` และ `form_fields` ใน phase แรก
- ถ้าต้องการให้ admin สร้างฟอร์มเองในอนาคต ควรเตรียม form builder ตั้งแต่ phase หลัง MVP

### 28.20 สถานะที่ยังต้องทำก่อน implement

- ออกแบบ wireframe ของฟอร์มหลัก
- กำหนด required fields รายฟอร์มอย่างละเอียด
- ยืนยัน running number format
- สร้าง `.docx` template จริง
- สร้าง `.xlsx` import/export template จริง
- ออกแบบ PDF layout
- กำหนด approval matrix ต่อเอกสาร
- กำหนด role ที่เห็น/แก้ไข/อนุมัติแต่ละฟอร์ม
- กำหนดฟอร์มใดอยู่ใน MVP และฟอร์มใดอยู่ phase ถัดไป

## 29. Roadmap

### Phase 1: MVP

- Login / Logout
- User / Role พื้นฐาน
- Requester Policy ค่าเริ่มต้น
- Dashboard พื้นฐาน
- สร้างใบแจ้งซ่อม
- รายการใบงาน
- รายละเอียดใบงาน
- อัปเดตสถานะ
- มอบหมายช่าง
- แนบรูปและวิดีโอ
- SLA พื้นฐาน
- Work Calendar พื้นฐาน

รายละเอียด scope ของ Phase 1 อยู่ใน `MVP Scope.md`

MVP ไม่รวม:

- Native mobile app
- Resident/Tenant self-login
- PM / CM / BM
- Defect & Warranty
- Equipment lifecycle
- Pause / Resume
- Stock / Inventory
- Procurement
- BOQ
- Utility
- EIA
- Daily Log
- Weekly / Monthly operation report
- LINE / Email automation
- ERP/accounting integration
- Form builder
- Document template จริงสำหรับ DOCX/PDF/XLSX

### Phase 2: SLA และ PM/CM Core

- SLA ตามหมวดงาน / priority / โครงการ
- วันหยุดและเวลาทำงาน
- แจ้งเตือนใกล้เกิน SLA
- Equipment List
- เพิ่มอุปกรณ์เอง
- Import Equipment XLSX / CSV
- Equipment lifecycle profile
- Warranty / asset aging tracking
- PM Plan
- PM Checklist
- สร้าง PM Work Order
- สร้าง CM Work Order
- สร้าง BM Work Order
- บันทึก downtime และ restored time
- Daily Log Template พื้นฐาน
- บันทึก Daily Log จากมือถือ / web

### Phase 3: Automation และ Pause

- PM Auto Generate
- CM Auto จาก PM Failed
- CM Auto จาก Daily Log ที่ไม่ผ่าน
- Breakdown alert / escalation
- Root cause บังคับก่อนปิด BM
- Lifecycle risk recalculation
- แจ้งเตือนอุปกรณ์เสี่ยงสูง / ใกล้หมดอายุ
- Pause / Resume Work Order
- หยุดนับ SLA ตาม pause policy
- แจ้งเตือนรออะไหล่ / รออนุมัติ
- มอบหมายช่างอัตโนมัติ
- Technician schedule

### Phase 4: Stock, Procurement, BOQ, Export และ Reporting

- Stock Item Master
- Warehouse
- รับเข้า / เบิก / คืน / โอน / ปรับยอด
- Low Stock Alert
- Supplier Master
- Purchase Request
- RFQ / Quotation
- Purchase Order
- Goods Receipt
- Procurement Approval
- BOQ Basic
- BOQ Approval
- Export XLSX / CSV / PDF / DOCX
- Document Template
- Reporting & Planning
- Weekly / Monthly Operation Report
- Daily Log Report
- Equipment Lifecycle Report
- Replacement Plan
- Breakdown / Downtime Report

### Phase 5: Utility, EIA และ Advanced Management

- Utility Meter
- Meter Reading
- Utility Alert
- EIA Conditions
- EIA Monitoring Plan
- EIA Reading
- EIA Non-compliance และ Corrective Action
- Executive Dashboard
- Report Schedule
- Email / LINE automation

### Phase 6: Production Ready

- Backup database
- Logging
- Error monitoring
- Security hardening
- Performance tuning
- Audit log ครบถ้วน
- Multi-project / multi-tenant hardening
- Role permission matrix ครบถ้วน

## 30. Open Questions ก่อน Implement

ควรยืนยันประเด็นเหล่านี้ก่อนเริ่มลงมือ:

1. [ตัดสินใจแล้ว] จะใช้ tech stack ใดเป็นหลัก: NestJS, Laravel หรือ Django: ใช้ NestJS + Prisma + PostgreSQL
2. [ตัดสินใจแล้ว] ต้องการ multi-tenant แยกข้อมูลหลายบริษัท หรือแค่หลายโครงการในบริษัทเดียว: ใช้ multi-project ภายในบริษัท/องค์กรเดียวใน phase แรก
3. [ตัดสินใจแล้ว] ลูกบ้านและผู้เช่าจะ login เข้าระบบเองหรือให้แอดมินแจ้งแทนเป็นหลัก: ให้แอดมินอาคาร/นิติ/พนักงานแจ้งแทนเป็นหลัก และปิด resident/tenant self-login เป็นค่าเริ่มต้น
4. [ตัดสินใจแล้ว] ต้องการ mobile app จริงหรือ responsive web เพียงพอใน phase แรก: ใช้ responsive web ใน phase แรก
5. [ตัดสินใจแล้ว] LINE ต้องใช้ LINE Notify, LINE Messaging API หรือยังไม่ทำใน MVP: ยังไม่ทำ LINE ใน MVP; ถ้าทำภายหลังให้ใช้ LINE Messaging API
6. [ตัดสินใจแล้ว] Export DOC เดิมจำเป็นจริงหรือใช้ DOCX เป็นหลัก: ใช้ DOCX เป็นหลัก ไม่รองรับ DOC เดิมใน MVP
7. [ตัดสินใจแล้ว] BOQ ต้องผูกกับระบบจัดซื้อเต็มรูปแบบหรือแค่ประเมินและอนุมัติ: เริ่มจากประเมินและอนุมัติ
8. [ตัดสินใจแล้ว] Stock ต้องรองรับ serial/lot ตั้งแต่แรกหรือทำภายหลัง: ไม่บังคับ serial/lot ใน MVP และเตรียมเพิ่มภายหลัง
9. [ตัดสินใจแล้ว] Utility ต้องคิดค่าใช้จ่าย/ออกบิลด้วยหรือบันทึกหน่วยใช้เท่านั้น: บันทึกหน่วยใช้และ alert เท่านั้นก่อน
10. [ตัดสินใจแล้ว] EIA ต้องมี format รายงานตาม template หน่วยงานใดเป็นพิเศษหรือไม่: ใช้ template กลางก่อน และรองรับ custom template รายโครงการภายหลัง
11. [ตัดสินใจแล้ว] Approval matrix ต้องกำหนดตามวงเงิน หมวดงาน หรือโครงการ: ใช้แบบผสม project + document type + amount band + role
12. [ตัดสินใจแล้ว] SLA ของงาน Critical ต้องนับ 24/7 ทุกโครงการหรือเลือกได้: เลือกได้รายโครงการ/หมวดงาน
13. [ตัดสินใจแล้ว] Daily Log ต้องมีการอนุมัติหลังส่งทุกครั้ง หรือส่งแล้วถือว่าปิดรอบทันที: ส่งแล้วถือว่าปิดรอบเป็น default และใช้ approval เฉพาะ template/โครงการที่กำหนด
14. [ตัดสินใจแล้ว] Procurement ต้องรองรับจัดซื้ออย่างเดียว หรือรวมจัดจ้างบริการ/ผู้รับเหมาตั้งแต่ phase แรก: รองรับข้อมูลทั้งสินค้าและบริการ แต่เปิด workflow แบบ basic ก่อน
15. [ตัดสินใจแล้ว] ต้องการให้ PO/GR เชื่อมบัญชีหรือ ERP ภายนอกหรือไม่: ไม่เชื่อม ERP/accounting ใน MVP
16. [ตัดสินใจแล้ว] อายุการใช้งานมาตรฐานของอุปกรณ์แต่ละประเภทจะใช้ค่ากลางของระบบ หรือให้องค์กรกำหนดเองทั้งหมด: ใช้ค่ากลางของระบบเป็น default และให้ override ได้
17. [ตัดสินใจแล้ว] Replacement Risk Score ต้องคำนวณจากสูตรง่ายก่อน หรือใช้ scoring หลายปัจจัยตั้งแต่ phase แรก: ใช้ simple weighted score หลายปัจจัย
18. [ตัดสินใจแล้ว] BM ต้องแยกจาก CM ในทุกหน้ารายงาน หรือให้เลือกดูรวมเป็น Corrective/Broken-down maintenance ได้ด้วย: แยก BM จาก CM ในรายงานหลัก และมีตัวเลือกดูรวม
19. [ตัดสินใจแล้ว] Downtime ของ BM ต้องนับแบบ calendar time 24/7 เสมอ หรือแยกตามเวลาทำงานของแต่ละโครงการ: นับ actual downtime แบบ calendar time 24/7 และเก็บ SLA counted time แยกตาม policy

รายละเอียด decision อยู่ใน `Decision Log.md` หัวข้อ `2026-06-13: Requirement Policy Decisions` และ `2026-06-13: Backend, Database และ File Storage Decisions`

## 31. Implementation Status

สถานะปัจจุบัน:

- Workspace ยังไม่มี source code
- เอกสารนี้เป็น requirement และ implementation planning document
- ยังไม่มี module ใดถูก implement จริง
- ขั้นตอนถัดไปคือเลือก tech stack และ scaffold project
