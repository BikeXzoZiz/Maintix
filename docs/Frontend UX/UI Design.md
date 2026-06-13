# Frontend UX/UI Design

เอกสารนี้เป็นแนวทางออกแบบ Frontend สำหรับ Maintix ระบบบริหารงานซ่อมบำรุงอาคาร คอนโด สำนักงาน และหมู่บ้าน โดยเน้นการใช้งานจริงของทีมปฏิบัติการ นิติ แอดมินอาคาร ช่าง ผู้จัดการ และผู้ใช้งานทั่วไป

## 1. Design Direction

Frontend ควรเป็น Operational Dashboard / Admin Web App ที่ใช้งานซ้ำทุกวัน ไม่ใช่ landing page หรือเว็บประชาสัมพันธ์

หลักการออกแบบ:

- เงียบ เรียบ อ่านง่าย ใช้งานเร็ว
- เน้นข้อมูลหนาแน่นแต่ไม่รก
- Table, filter, status, action ต้องชัด
- ใช้สีเพื่อบอกสถานะ ไม่ใช้สีตกแต่งเกินจำเป็น
- รองรับ desktop เป็นหลักสำหรับแอดมิน/ผู้จัดการ
- รองรับ mobile สำหรับแจ้งซ่อม ช่าง Daily Log และอัปโหลดรูป/วิดีโอ
- ทุกหน้าต้องเห็น action สำคัญโดยไม่ต้องเลื่อนหาเยอะ

โทน UI:

- Background: เทาอ่อน / ขาว
- Primary: น้ำเงินหรือเขียวเข้มที่ดูเป็นระบบงาน
- Status color:
  - New: blue
  - In Progress: amber
  - Completed: green
  - Overdue / Critical: red
  - Paused / Waiting: gray or orange
  - Draft: slate

หลีกเลี่ยง:

- Hero section
- การ์ดซ้อนการ์ด
- gradient หนัก ๆ
- dashboard ที่ดูเป็น marketing
- font ใหญ่เกินกับหน้าระบบงาน

## 2. App Shell

โครงหลักของระบบ:

```text
Sidebar
Top Bar
Main Content
Right Drawer / Modal
Toast / Notification
```

### 2.1 Sidebar

Sidebar ใช้เป็น navigation หลัก

เมนูหลัก:

- Dashboard
- Tickets
- Work Orders
- PM / CM / BM
- Defect & Warranty
- Equipment
- Daily Log
- Stock
- Procurement
- BOQ
- Utility
- EIA
- Reports
- Export Jobs
- Settings

พฤติกรรม:

- Desktop: sidebar ค้างซ้าย
- Tablet: sidebar ย่อเป็น icon
- Mobile: ใช้ bottom navigation เฉพาะ role ที่ใช้งานภาคสนาม หรือ hamburger drawer

### 2.2 Top Bar

ข้อมูลใน top bar:

- Project switcher
- Global search
- Quick create button
- Notification icon
- Current user / role
- Language ถ้ารองรับหลายภาษา

Quick create menu:

- แจ้งซ่อมใหม่
- สร้าง Work Order
- บันทึก Daily Log
- สร้าง PM
- สร้าง PR
- เพิ่ม Equipment

### 2.3 Main Content

ทุกหน้าควรมี:

- Page title
- Short status summary
- Filter / search
- Primary action
- Content area

Layout:

```text
Page Header
Filter Bar
Summary / Tabs
Table or Main View
Pagination / Bulk Action
```

## 3. Responsive Strategy

Desktop:

- เหมาะกับ dashboard, reports, approvals, data tables
- ใช้ table เต็มพื้นที่
- ใช้ side panel สำหรับ detail preview

Tablet:

- เหมาะกับ supervisor และ technician
- table ลด column
- ใช้ tabs และ drawer

Mobile:

- เหมาะกับ resident, technician, daily log
- ใช้ card list แทน table
- action สำคัญเป็น bottom sticky action
- upload รูป/วิดีโอเข้าถึงง่าย

Mobile first workflows:

- Create Ticket
- Update Work Order
- Pause / Resume
- Daily Log
- PM Checklist
- Stock Issue
- Meter Reading
- Defect photo capture

## 4. Role-Based Home

### 4.1 Resident / Tenant

หน้าแรกควรเรียบมาก:

- ปุ่มแจ้งซ่อมใหม่
- รายการใบงานของฉัน
- สถานะล่าสุด
- งานรอยืนยัน
- ประวัติการแจ้งซ่อม

ไม่ควรเห็น:

- dashboard เชิงผู้บริหาร
- stock/procurement
- SLA ภายในที่ไม่เกี่ยวข้อง

### 4.2 Technician

หน้าแรก:

- งานวันนี้
- งานที่ได้รับมอบหมาย
- งานใกล้เกิน SLA
- งาน paused / waiting parts
- PM Checklist ที่ต้องทำ
- Daily Log ที่ต้องส่ง

Action สำคัญ:

- เริ่มงาน
- อัปเดตสถานะ
- แนบรูป/วิดีโอ
- เบิกอะไหล่
- Pause
- Complete

### 4.3 Supervisor

หน้าแรก:

- งานรอมอบหมาย
- technician workload
- งานใกล้เกิน SLA
- Breakdown critical
- Daily Log exception
- PM overdue

Action สำคัญ:

- Assign
- Reassign
- Approve pause
- Approve stock issue
- Review checklist fail

### 4.4 Project Admin / Manager

หน้าแรก:

- ภาพรวมโครงการ
- SLA compliance
- PM compliance
- Breakdown / downtime
- Defect & warranty aging
- Stock low
- PR / PO pending
- Report pending approval

### 4.5 Super Admin

หน้าแรก:

- ภาพรวมทุกโครงการ
- project comparison
- system health
- user count
- export jobs
- notification status

## 5. Dashboard Design

Dashboard ไม่ควรเป็นกราฟเยอะเกิน แต่ควรตอบว่า “วันนี้ต้องจัดการอะไร”

### 5.1 Dashboard Layout

Desktop:

```text
Top KPI Row
Urgent Action Row
Charts Row
Operational Tables
Recent Activity
```

KPI cards:

- งานใหม่
- งานกำลังดำเนินการ
- งานเกิน SLA
- งานหยุดอยู่
- PM วันนี้
- BM critical
- Stock low
- PR/PO pending

### 5.2 Dashboard Widgets

Widgets:

- SLA Gauge
- Ticket Trend
- Work Order by Status
- PM Compliance
- Breakdown Downtime
- Equipment Risk
- Technician Workload
- Stock Low
- Procurement Pending
- Defect Aging
- Daily Log Exception
- Recent Activity

### 5.3 Widget Behavior

- ทุก widget click เข้า filtered list ได้
- มี time range filter
- มี project/building filter
- chart ต้องไม่แทน table ทั้งหมด
- สีแดงใช้เฉพาะเรื่อง critical/overdue

## 6. List / Table Pattern

หน้ารายการส่วนใหญ่ใช้ pattern เดียวกัน

ตัวอย่างหน้า:

- Ticket List
- Work Orders
- Equipment
- Stock Items
- PR / PO
- BOQ
- Defect Claims
- EIA
- Reports

### 6.1 Table Header

ควรมี:

- Search
- Filter button
- Saved views
- Export
- Bulk action
- Primary create button

### 6.2 Filters

Filter ทั่วไป:

- Project
- Building
- Status
- Priority
- Category
- Assignee
- Date range
- SLA status

Advanced filter เปิดเป็น drawer:

- Equipment
- Vendor
- Warranty status
- Cost range
- Approval status
- Created by

### 6.3 Table Columns

แนวทาง:

- Column แรกเป็น document no. กดเข้า detail ได้
- Status เป็น badge
- Priority เป็น badge/icon
- Due date แสดง relative + absolute date
- Assignee แสดง avatar/name
- Action อยู่ท้ายแถว

### 6.4 Bulk Actions

ตัวอย่าง:

- Assign
- Change status
- Export
- Print
- Approve
- Cancel

ต้องมี confirmation สำหรับ action สำคัญ

## 7. Detail Page Pattern

Detail page ควรมีโครงเดียวกันทุก module

```text
Header
Status / Action Bar
Main Details
Tabs
Timeline
Right Summary Panel
```

### 7.1 Header

แสดง:

- Document no.
- Title
- Status
- Priority
- Project / location
- Primary actions

Primary actions:

- Assign
- Start
- Pause
- Resume
- Complete
- Approve
- Reject
- Export

### 7.2 Tabs

Tabs ทั่วไป:

- Overview
- Timeline
- Checklist
- Attachments
- Parts / Stock
- Cost / BOQ
- Approval
- Comments
- Audit Log

เฉพาะ Equipment:

- Overview
- Maintenance History
- PM Plan
- Breakdown
- Lifecycle
- Attachments

เฉพาะ Procurement:

- Overview
- Items
- Quotations
- Approval
- Goods Receipt
- Attachments

## 8. Form Pattern

Form ควรแบ่งเป็น section ไม่ใช่ form ยาว ๆ ก้อนเดียว

Section มาตรฐาน:

- Basic Information
- Location
- Details
- Assignment
- Attachments
- Approval

### 8.1 Field Rules

- Required field ต้องมี marker ชัด
- Error แสดงใต้ field
- Date/time ใช้ picker
- Lookup field ต้อง search ได้
- Upload ต้อง preview ได้
- Long form ต้อง autosave draft
- Submit แล้วต้องแสดง review summary ก่อน final submit ถ้าเป็นเอกสารสำคัญ

### 8.2 Attachment UX

รองรับ:

- Image
- Video
- PDF
- DOCX
- XLSX

สำหรับ mobile:

- Take photo
- Record video
- Choose from gallery
- Compress video ถ้าจำเป็น
- Show upload progress

Attachment card:

- thumbnail
- file name
- file size
- uploaded by
- uploaded at
- remove button ตาม permission

### 8.3 Validation

ควรมี validation:

- Required
- Date range
- Numeric range
- File type
- File size
- Duplicate document no.
- Current meter reading >= previous reading
- Quantity <= stock available

## 9. Key Screens

### 9.1 Create Ticket

Mobile priority screen

Layout:

- Location
- Category
- Description
- Priority
- Contact
- Photo / video upload
- Submit

UX:

- ใช้ step form ได้ถ้าหน้าจอเล็ก
- Category เลือกด้วย searchable list
- ถ้า requester ไม่มีสิทธิ์ ให้ซ่อนปุ่มและแจ้ง policy

### 9.2 Ticket Detail

ควรเห็นทันที:

- สถานะ
- SLA countdown
- ผู้รับผิดชอบ
- Timeline ล่าสุด
- รูป/วิดีโอแนบ
- Action ถัดไป

### 9.3 Assignment Board

รูปแบบ:

- Kanban ตาม status
- หรือ list พร้อม technician workload

เหมาะกับ supervisor

### 9.4 PM Checklist

Mobile/tablet priority

UX:

- checklist แตะง่าย
- pass/fail ชัด
- fail แล้วเปิด note/photo ทันที
- numeric reading กรอกง่าย
- submit แล้วสร้าง CM ได้ถ้าตั้งค่าไว้

### 9.5 Breakdown

ควรเน้นเวลาสำคัญ:

- breakdown_at
- reported_at
- acknowledged_at
- restored_at
- downtime

UI:

- red status สำหรับ critical
- root cause required ก่อน close
- timeline แยก response และ repair

### 9.6 Equipment Detail

แสดง:

- สถานะอุปกรณ์
- QR code
- location
- warranty
- lifecycle score
- PM history
- CM/BM history
- cost summary
- replacement recommendation

### 9.7 Stock Issue

UX:

- search item เร็ว
- แสดง stock available
- warning ถ้าต่ำกว่า min stock
- quantity stepper
- reference work order

### 9.8 Procurement Approval

Manager-facing screen

แสดง:

- requester
- reason
- budget
- line items
- quotation comparison
- approval history

Action:

- Approve
- Reject
- Request revision

### 9.9 Daily Log

Mobile priority

UX:

- เลือก template
- checklist ตามรอบ
- save draft
- submit
- exception highlight
- photo required on fail

### 9.10 Reports

Report page:

- report type
- period
- project/building
- preview
- generate
- export
- schedule

Generated report detail:

- status
- generated by
- generated at
- file list
- approval

## 10. Component Set

Core components:

- AppShell
- Sidebar
- TopBar
- PageHeader
- KPI Card
- Status Badge
- Priority Badge
- SLA Timer
- DataTable
- FilterBar
- AdvancedFilterDrawer
- DetailTabs
- Timeline
- AttachmentUploader
- AttachmentGallery
- ApprovalPanel
- CommentThread
- AuditLogTable
- ChecklistBuilder
- ChecklistRunner
- DocumentExportButton
- ConfirmDialog
- Toast

Icons:

- ใช้ icon library เช่น lucide-react
- ปุ่ม action ใช้ icon + tooltip เมื่อเป็น icon-only
- action สำคัญใช้ text + icon

## 11. Status & Badge Design

Ticket status:

- New
- Acknowledged
- Assigned
- In Progress
- Paused
- Waiting Parts
- Completed
- Closed
- Cancelled
- Overdue

Priority:

- Critical
- High
- Medium
- Low

SLA:

- On Track
- Due Soon
- Breached
- Paused

Stock:

- Available
- Low Stock
- Out of Stock
- Reserved

Procurement:

- Draft
- Submitted
- Approved
- Rejected
- Ordered
- Partially Received
- Received

## 12. Empty / Loading / Error States

Empty state:

- ข้อความสั้น
- action ที่เหมาะสม
- ไม่ใช้ภาพตกแต่งใหญ่

ตัวอย่าง:

- ยังไม่มีใบงาน
- ไม่มีงานที่ตรงกับ filter
- ยังไม่มีเอกสารแนบ
- ยังไม่มีประวัติการซ่อม

Loading:

- skeleton table
- skeleton card
- loading spinner เฉพาะ action

Error:

- แสดงสาเหตุแบบอ่านง่าย
- มี retry
- ถ้า permission denied ให้บอกว่าไม่มีสิทธิ์

## 13. Accessibility

ข้อกำหนด:

- สี status ต้องมี text ประกอบ
- keyboard navigation ได้ใน form/table
- focus state ชัด
- contrast อ่านได้
- form error ไม่พึ่งสีอย่างเดียว
- ปุ่ม icon-only ต้องมี tooltip/aria-label

## 14. Frontend Routes

ตัวอย่าง routes:

```text
/login
/dashboard
/tickets
/tickets/new
/tickets/:id
/work-orders
/work-orders/:id
/pm/plans
/pm/work-orders
/cm/work-orders
/breakdowns
/breakdowns/:id
/defects
/defects/:id
/equipment
/equipment/:id
/equipment/:id/lifecycle
/daily-logs
/stock/items
/stock/movements
/procurement/pr
/procurement/po
/procurement/gr
/boq
/utility/meters
/utility/readings
/eia
/reports
/reports/operation
/exports
/settings/users
/settings/roles
/settings/sla
/settings/forms
/settings/document-templates
/settings/document-numbers
```

## 15. MVP Frontend Scope

Phase 1 frontend ควรทำก่อน:

- Login
- App shell
- Dashboard basic
- Ticket list
- Create ticket
- Ticket detail
- Upload รูป/วิดีโอ
- Assignment basic
- Status update
- User/role basic
- SLA badge/countdown basic
- Work calendar basic

Routes ที่อยู่ใน MVP:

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

Modal / drawer ใน MVP:

- Assign technician
- Update status
- Upload attachment
- Advanced filter
- Confirm close/cancel

รายละเอียด scope กลางอยู่ใน `MVP Scope.md`

รายละเอียด wireframe และ form detail ของ MVP อยู่ใน `MVP Wireframes and Form Detail.md`

ยังไม่ควรทำใน MVP ถ้าต้องลด scope:

- form builder
- custom dashboard builder
- advanced report designer
- complex approval matrix UI
- mobile app native
