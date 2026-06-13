# Database Design

เอกสารนี้เป็นแบบออกแบบฐานข้อมูลของ Maintix สำหรับใช้ก่อนเริ่ม implement จริง โดยอิงจาก `implement.md` และแยกลงรายละเอียดด้าน schema, table, columns, relationship, index, enum, migration และ seed data

Database ที่แนะนำ: PostgreSQL

## 1. Design Goals

เป้าหมายของ database:

- รองรับหลายโครงการในระบบเดียว
- แยกสิทธิ์ข้อมูลตาม role และ project
- รองรับ ticket, PM, CM, BM, defect, warranty, stock, procurement, BOQ, utility, EIA, daily log และ reporting
- เก็บ audit trail ของ action สำคัญ
- รองรับ attachment รูปภาพ วิดีโอ และเอกสาร
- รองรับ import/export ข้อมูลปริมาณมาก
- รองรับการขยายเป็น multi-tenant ในอนาคต
- ออกแบบให้ query dashboard และ report ได้เร็วพอ

## 2. Database Conventions

### 2.1 Naming

ใช้รูปแบบ:

```text
table_name: snake_case plural
column_name: snake_case
primary_key: id
foreign_key: {table_singular}_id
timestamp: *_at
boolean: is_* หรือ has_*
enum/status: *_status หรือ status
```

ตัวอย่าง:

```text
users
work_orders
project_id
created_at
is_active
approval_status
```

### 2.2 Primary Key

แนะนำใช้ UUID:

```sql
id uuid primary key default gen_random_uuid()
```

เหตุผล:

- เหมาะกับ distributed system
- export/import ข้ามระบบง่าย
- ลดการเดา id จาก URL

ถ้าใช้ PostgreSQL ต้องเปิด extension:

```sql
create extension if not exists pgcrypto;
```

### 2.3 Common Columns

ตารางหลักส่วนใหญ่ควรมี:

```text
id
created_at
updated_at
deleted_at
created_by
updated_by
deleted_by
```

ใช้ `deleted_at` สำหรับ soft delete ใน master data และเอกสารสำคัญ

ตาราง log/history ไม่ควร soft delete ยกเว้นมี policy ชัดเจน

### 2.4 Document Columns

ตารางที่เป็นเอกสารควรมี:

```text
document_no
project_id
status
submitted_at
approved_at
closed_at
cancelled_at
created_by
```

### 2.5 Money

ใช้:

```sql
numeric(14,2)
```

ห้ามใช้ floating point สำหรับเงิน

### 2.6 Date / Time

ใช้:

```text
timestamptz สำหรับเวลาจริง
date สำหรับรอบบิล/วันที่เอกสาร
time สำหรับเวลาเริ่ม/สิ้นสุด work calendar
```

ระบบควรเก็บเป็น UTC ใน database และแสดงตาม timezone ของ project/user

### 2.7 Attachment

ไฟล์จริงเก็บใน object storage หรือ local storage

Database เก็บ metadata:

```text
file_name
file_path
mime_type
file_size
storage_driver
uploaded_by
uploaded_at
```

## 3. Multi-Tenant / Project Scope

Phase แรกอาจใช้ `projects` เป็นขอบเขตข้อมูลหลัก

ถ้าต้องการ multi-tenant เต็มรูปแบบในอนาคต เพิ่ม:

```text
organizations
organization_id
```

แนวทางแนะนำ:

- Phase 1: ใช้ project scope
- Phase หลัง: เพิ่ม organization scope โดย migration

ตารางที่ควรมี `project_id`:

- buildings
- units
- users_projects
- tickets
- work_orders
- equipments
- inventory warehouses
- procurement documents
- BOQ
- utility meters
- EIA
- reports
- settings ที่แยกตามโครงการ

## 4. Core Master Tables

### 4.1 users

เก็บผู้ใช้งานระบบ

```text
id uuid pk
username varchar unique
email varchar unique nullable
phone varchar nullable
password_hash text
first_name varchar
last_name varchar
display_name varchar
avatar_url text nullable
is_active boolean default true
last_login_at timestamptz nullable
created_at timestamptz
updated_at timestamptz
deleted_at timestamptz nullable
```

Indexes:

```text
unique(username)
unique(email) where email is not null
idx_users_is_active
```

### 4.2 roles

```text
id uuid pk
role_key varchar unique
name_th varchar
name_en varchar nullable
description text nullable
is_system boolean default false
created_at
updated_at
```

Seed roles:

```text
super_admin
project_admin
manager
supervisor
technician
juristic
building_admin
employee
resident
tenant
security
vendor
```

### 4.3 permissions

```text
id uuid pk
permission_key varchar unique
module varchar
action varchar
description text nullable
created_at
```

### 4.4 role_permissions

```text
role_id uuid fk roles.id
permission_id uuid fk permissions.id
created_at
primary key(role_id, permission_id)
```

### 4.5 user_roles

ผู้ใช้หนึ่งคนมีหลาย role ได้

```text
user_id uuid fk users.id
role_id uuid fk roles.id
project_id uuid nullable fk projects.id
created_at
primary key(user_id, role_id, project_id)
```

### 4.6 projects

```text
id uuid pk
project_code varchar unique
project_name varchar
project_type varchar
address text nullable
timezone varchar default 'Asia/Bangkok'
is_active boolean default true
created_at
updated_at
deleted_at
```

project_type enum:

```text
condo
office
village
mixed_use
other
```

### 4.7 buildings

```text
id uuid pk
project_id uuid fk projects.id
building_code varchar
building_name varchar
is_active boolean default true
created_at
updated_at
deleted_at
```

Unique:

```text
unique(project_id, building_code)
```

### 4.8 floors

```text
id uuid pk
project_id uuid fk projects.id
building_id uuid fk buildings.id
floor_code varchar
floor_name varchar
sort_order int default 0
created_at
updated_at
```

### 4.9 units

ห้อง ยูนิต บ้าน หรือพื้นที่ใช้งาน

```text
id uuid pk
project_id uuid fk projects.id
building_id uuid nullable fk buildings.id
floor_id uuid nullable fk floors.id
unit_code varchar
unit_name varchar nullable
unit_type varchar
owner_user_id uuid nullable fk users.id
tenant_user_id uuid nullable fk users.id
is_active boolean default true
created_at
updated_at
deleted_at
```

unit_type enum:

```text
room
house
office
common_area
machine_room
parking
other
```

## 5. Requester Policy

### 5.1 ticket_requester_policies

```text
id uuid pk
project_id uuid nullable fk projects.id
role_key varchar
can_create_ticket boolean default false
created_at
updated_at
```

Default seed:

```text
juristic = true
building_admin = true
employee = true
resident = false
tenant = false
```

Unique:

```text
unique(project_id, role_key)
```

## 6. Ticket / Repair Request

### 6.1 ticket_categories

```text
id uuid pk
category_code varchar unique
name_th varchar
name_en varchar nullable
parent_id uuid nullable fk ticket_categories.id
default_priority varchar nullable
is_active boolean default true
sort_order int default 0
created_at
updated_at
```

Seed categories:

```text
electrical
plumbing
hvac
internet
lift
structure
cleaning
security
fa_system
cctv
access_control
generator
fire_pump
lighting
sanitary
other
```

### 6.2 tickets

```text
id uuid pk
ticket_no varchar unique
project_id uuid fk projects.id
building_id uuid nullable fk buildings.id
floor_id uuid nullable fk floors.id
unit_id uuid nullable fk units.id
location_text text nullable
requester_id uuid fk users.id
contact_name varchar nullable
contact_phone varchar nullable
category_id uuid fk ticket_categories.id
priority varchar
status varchar
description text
preferred_access_at timestamptz nullable
assigned_team_id uuid nullable
assigned_to uuid nullable fk users.id
sla_policy_id uuid nullable
sla_due_at timestamptz nullable
acknowledged_at timestamptz nullable
completed_at timestamptz nullable
closed_at timestamptz nullable
cancelled_at timestamptz nullable
created_by uuid fk users.id
created_at
updated_at
deleted_at
```

priority enum:

```text
critical
high
medium
low
```

status enum:

```text
new
acknowledged
pending_assignment
assigned
in_progress
waiting_parts
waiting_approval
rescheduled
paused
completed
pending_confirmation
closed
cancelled
sla_breached
```

Indexes:

```text
unique(ticket_no)
idx_tickets_project_status
idx_tickets_project_created_at
idx_tickets_assigned_to_status
idx_tickets_sla_due_at
idx_tickets_category_id
```

### 6.3 ticket_assignments

```text
id uuid pk
ticket_id uuid fk tickets.id
assigned_to uuid fk users.id
assigned_by uuid fk users.id
assigned_at timestamptz
note text nullable
```

### 6.4 ticket_comments

```text
id uuid pk
ticket_id uuid fk tickets.id
comment_text text
is_internal boolean default false
created_by uuid fk users.id
created_at
updated_at
deleted_at
```

### 6.5 ticket_attachments

```text
id uuid pk
ticket_id uuid fk tickets.id
attachment_id uuid fk attachments.id
attachment_type varchar
created_at
```

attachment_type enum:

```text
before_photo
after_photo
video
document
other
```

## 7. Work Orders / PM / CM / BM

### 7.1 work_orders

ใช้เป็นตารางกลางของ PM, CM, BM และ work order ที่เกิดจาก ticket

```text
id uuid pk
work_order_no varchar unique
project_id uuid fk projects.id
work_order_type varchar
source_type varchar nullable
source_id uuid nullable
ticket_id uuid nullable fk tickets.id
equipment_id uuid nullable fk equipments.id
title varchar
description text nullable
priority varchar
status varchar
assigned_to uuid nullable fk users.id
assigned_team_id uuid nullable
sla_policy_id uuid nullable
sla_due_at timestamptz nullable
scheduled_start_at timestamptz nullable
scheduled_end_at timestamptz nullable
started_at timestamptz nullable
completed_at timestamptz nullable
closed_at timestamptz nullable
created_by uuid fk users.id
created_at
updated_at
deleted_at
```

work_order_type enum:

```text
repair
pm
cm
bm
inspection
emergency
```

source_type enum:

```text
ticket
pm_plan
daily_log
utility
eia
defect
manual
```

### 7.2 work_order_pauses

```text
id uuid pk
work_order_id uuid fk work_orders.id
pause_reason varchar
pause_note text nullable
paused_by uuid fk users.id
paused_at timestamptz
resume_note text nullable
resumed_by uuid nullable fk users.id
resumed_at timestamptz nullable
duration_minutes int nullable
affects_sla boolean default true
created_at
updated_at
```

### 7.3 pm_plans

```text
id uuid pk
plan_no varchar unique
project_id uuid fk projects.id
plan_name varchar
description text nullable
frequency_type varchar
frequency_interval int default 1
start_date date
end_date date nullable
generate_days_before int default 7
checklist_template_id uuid nullable
assigned_to uuid nullable fk users.id
status varchar
created_by uuid fk users.id
created_at
updated_at
deleted_at
```

frequency_type enum:

```text
daily
weekly
monthly
quarterly
yearly
custom
```

### 7.4 pm_plan_equipments

```text
pm_plan_id uuid fk pm_plans.id
equipment_id uuid fk equipments.id
primary key(pm_plan_id, equipment_id)
```

### 7.5 pm_checklists

```text
id uuid pk
project_id uuid fk projects.id
checklist_name varchar
category_id uuid nullable fk equipment_categories.id
is_active boolean default true
created_at
updated_at
```

### 7.6 pm_checklist_items

```text
id uuid pk
checklist_id uuid fk pm_checklists.id
item_label varchar
result_type varchar
is_required boolean default true
requires_photo_on_fail boolean default false
create_cm_on_fail boolean default false
sort_order int default 0
created_at
updated_at
```

result_type enum:

```text
pass_fail
yes_no
number
text
photo
```

### 7.7 work_order_checklist_results

```text
id uuid pk
work_order_id uuid fk work_orders.id
checklist_item_id uuid fk pm_checklist_items.id
result_value text nullable
result_status varchar nullable
note text nullable
created_by uuid fk users.id
created_at
updated_at
```

### 7.8 breakdown_events

เก็บรายละเอียด BM โดยเฉพาะ

```text
id uuid pk
work_order_id uuid fk work_orders.id
equipment_id uuid fk equipments.id
breakdown_at timestamptz
reported_at timestamptz
acknowledged_at timestamptz nullable
repair_started_at timestamptz nullable
restored_at timestamptz nullable
downtime_minutes int nullable
impact_description text nullable
symptom text
root_cause_id uuid nullable fk breakdown_root_causes.id
corrective_action text nullable
workaround text nullable
is_critical boolean default false
created_at
updated_at
```

Indexes:

```text
idx_breakdown_equipment_date
idx_breakdown_project_from_work_order
```

### 7.9 breakdown_root_causes

```text
id uuid pk
root_cause_code varchar unique
name_th varchar
name_en varchar nullable
is_active boolean default true
created_at
updated_at
```

Seed:

```text
wear_and_tear
lack_of_pm
electrical_fault
mechanical_fault
human_error
vendor_installation_issue
environment_issue
unknown
```

## 8. Equipment / Lifecycle

### 8.1 equipment_categories

```text
id uuid pk
category_code varchar unique
name_th varchar
name_en varchar nullable
default_useful_life_years int nullable
is_active boolean default true
created_at
updated_at
```

### 8.2 equipments

```text
id uuid pk
equipment_code varchar unique
project_id uuid fk projects.id
building_id uuid nullable fk buildings.id
floor_id uuid nullable fk floors.id
unit_id uuid nullable fk units.id
category_id uuid fk equipment_categories.id
equipment_name varchar
brand varchar nullable
model varchar nullable
serial_no varchar nullable
install_date date nullable
warranty_expire_date date nullable
useful_life_years int nullable
criticality varchar default 'medium'
status varchar
qr_code varchar nullable
barcode varchar nullable
responsible_user_id uuid nullable fk users.id
created_at
updated_at
deleted_at
```

criticality enum:

```text
critical
high
medium
low
```

status enum:

```text
active
fault
inactive
retired
removed
```

Indexes:

```text
unique(equipment_code)
idx_equipments_project_category
idx_equipments_project_status
idx_equipments_warranty_expire_date
```

### 8.3 equipment_maintenance_history

```text
id uuid pk
equipment_id uuid fk equipments.id
work_order_id uuid nullable fk work_orders.id
history_type varchar
description text
cost_amount numeric(14,2) default 0
downtime_minutes int default 0
created_at
```

history_type enum:

```text
pm
cm
bm
repair
inspection
replacement
note
```

### 8.4 equipment_lifecycle_profiles

กำหนด policy อายุใช้งานต่อประเภทอุปกรณ์

```text
id uuid pk
category_id uuid fk equipment_categories.id
project_id uuid nullable fk projects.id
useful_life_years int
warning_before_months int default 12
high_risk_cost_ratio numeric(5,2) nullable
high_risk_failure_count int nullable
created_at
updated_at
```

### 8.5 equipment_lifecycle_scores

```text
id uuid pk
equipment_id uuid fk equipments.id
calculated_at timestamptz
current_age_months int nullable
remaining_life_months int nullable
life_used_percent numeric(5,2) nullable
failure_count_12m int default 0
maintenance_cost_12m numeric(14,2) default 0
downtime_minutes_12m int default 0
mttr_minutes numeric(12,2) nullable
mtbf_hours numeric(12,2) nullable
risk_score numeric(5,2)
recommendation varchar
created_at
```

### 8.6 equipment_replacement_plans

```text
id uuid pk
plan_no varchar unique
project_id uuid fk projects.id
equipment_id uuid fk equipments.id
reason text
recommended_replace_date date nullable
estimated_cost numeric(14,2) nullable
status varchar
boq_id uuid nullable fk boqs.id
pr_id uuid nullable
created_by uuid fk users.id
created_at
updated_at
```

status enum:

```text
draft
submitted
approved
rejected
converted_to_pr
completed
cancelled
```

## 9. Defect & Warranty

### 9.1 warranty_contracts

```text
id uuid pk
project_id uuid fk projects.id
contract_no varchar
vendor_id uuid nullable fk suppliers.id
contract_name varchar
warranty_start_date date
warranty_end_date date
description text nullable
status varchar
created_at
updated_at
deleted_at
```

### 9.2 warranty_contract_items

```text
id uuid pk
warranty_contract_id uuid fk warranty_contracts.id
item_type varchar
item_id uuid nullable
category varchar nullable
description text
warranty_start_date date
warranty_end_date date
created_at
updated_at
```

### 9.3 defect_claims

```text
id uuid pk
claim_no varchar unique
project_id uuid fk projects.id
building_id uuid nullable fk buildings.id
floor_id uuid nullable fk floors.id
unit_id uuid nullable fk units.id
location_text text nullable
claim_type varchar
category_id uuid nullable fk ticket_categories.id
description text
found_date date
reported_by uuid fk users.id
internal_owner_id uuid nullable fk users.id
vendor_id uuid nullable fk suppliers.id
warranty_contract_id uuid nullable fk warranty_contracts.id
warranty_start_date date nullable
warranty_end_date date nullable
is_under_warranty boolean nullable
priority varchar
status varchar
due_at timestamptz nullable
accepted_at timestamptz nullable
closed_at timestamptz nullable
created_at
updated_at
deleted_at
```

claim_type enum:

```text
defect
warranty_claim
rework
punch_list
```

### 9.4 defect_claim_inspections

```text
id uuid pk
defect_claim_id uuid fk defect_claims.id
inspection_date date
inspector_id uuid fk users.id
result varchar
note text nullable
created_at
updated_at
```

result enum:

```text
accepted
rejected
rework_required
```

### 9.5 defect_claim_reworks

```text
id uuid pk
defect_claim_id uuid fk defect_claims.id
rework_no int
reason text
assigned_vendor_id uuid nullable fk suppliers.id
due_at timestamptz nullable
status varchar
created_at
updated_at
```

### 9.6 defect_claim_attachments

```text
id uuid pk
defect_claim_id uuid fk defect_claims.id
attachment_id uuid fk attachments.id
attachment_type varchar
created_at
```

## 10. SLA / Calendar

### 10.1 sla_policies

```text
id uuid pk
project_id uuid nullable fk projects.id
category_id uuid nullable fk ticket_categories.id
work_order_type varchar nullable
priority varchar
response_minutes int
resolution_minutes int
calendar_mode varchar
is_active boolean default true
created_at
updated_at
```

calendar_mode enum:

```text
business_hours
calendar_24_7
custom
```

### 10.2 sla_logs

```text
id uuid pk
reference_type varchar
reference_id uuid
event_type varchar
event_at timestamptz
remaining_minutes int nullable
note text nullable
created_at
```

reference_type:

```text
ticket
work_order
defect_claim
```

### 10.3 work_calendars

```text
id uuid pk
project_id uuid fk projects.id
calendar_name varchar
weekday int
start_time time
end_time time
is_working_day boolean default true
created_at
updated_at
```

### 10.4 holidays

```text
id uuid pk
project_id uuid nullable fk projects.id
holiday_date date
holiday_name varchar
is_active boolean default true
created_at
updated_at
```

### 10.5 technician_schedules

```text
id uuid pk
project_id uuid fk projects.id
technician_id uuid fk users.id
schedule_date date
start_time time
end_time time
status varchar
note text nullable
created_at
updated_at
```

status enum:

```text
available
busy
leave
off
on_call
```

## 11. Stock / Inventory

### 11.1 inventory_categories

```text
id uuid pk
category_code varchar unique
name_th varchar
name_en varchar nullable
parent_id uuid nullable fk inventory_categories.id
is_active boolean default true
created_at
updated_at
```

### 11.2 inventory_items

```text
id uuid pk
item_code varchar unique
item_name varchar
category_id uuid fk inventory_categories.id
unit varchar
brand varchar nullable
model varchar nullable
barcode varchar nullable
default_supplier_id uuid nullable fk suppliers.id
min_stock numeric(14,2) default 0
average_cost numeric(14,2) default 0
status varchar
created_at
updated_at
deleted_at
```

### 11.3 warehouses

```text
id uuid pk
project_id uuid nullable fk projects.id
warehouse_code varchar
warehouse_name varchar
warehouse_type varchar
manager_id uuid nullable fk users.id
is_active boolean default true
created_at
updated_at
deleted_at
```

warehouse_type:

```text
central
project
building
technician
vehicle
```

### 11.4 stock_balances

```text
warehouse_id uuid fk warehouses.id
item_id uuid fk inventory_items.id
quantity_on_hand numeric(14,2) default 0
quantity_reserved numeric(14,2) default 0
average_cost numeric(14,2) default 0
updated_at
primary key(warehouse_id, item_id)
```

### 11.5 stock_movements

```text
id uuid pk
movement_no varchar unique
warehouse_id uuid fk warehouses.id
item_id uuid fk inventory_items.id
movement_type varchar
quantity numeric(14,2)
unit_cost numeric(14,2) nullable
reference_type varchar nullable
reference_id uuid nullable
performed_by uuid fk users.id
approved_by uuid nullable fk users.id
note text nullable
created_at
```

movement_type:

```text
receive
issue
return
transfer_in
transfer_out
adjustment
cancel
```

### 11.6 work_order_parts

```text
id uuid pk
work_order_id uuid fk work_orders.id
item_id uuid fk inventory_items.id
warehouse_id uuid fk warehouses.id
quantity numeric(14,2)
unit_cost numeric(14,2)
issued_by uuid nullable fk users.id
issued_at timestamptz nullable
returned_quantity numeric(14,2) default 0
created_at
updated_at
```

## 12. Procurement

### 12.1 suppliers

```text
id uuid pk
supplier_code varchar unique
supplier_name varchar
tax_id varchar nullable
address text nullable
phone varchar nullable
email varchar nullable
status varchar
created_at
updated_at
deleted_at
```

status enum:

```text
approved
blocked
inactive
draft
```

### 12.2 supplier_contacts

```text
id uuid pk
supplier_id uuid fk suppliers.id
contact_name varchar
phone varchar nullable
email varchar nullable
position varchar nullable
is_primary boolean default false
created_at
updated_at
```

### 12.3 procurement_requests

```text
id uuid pk
pr_no varchar unique
project_id uuid fk projects.id
request_type varchar
requester_id uuid fk users.id
request_date date
required_date date nullable
reason text
status varchar
estimated_amount numeric(14,2) default 0
source_type varchar nullable
source_id uuid nullable
created_at
updated_at
deleted_at
```

request_type:

```text
purchase
service
```

### 12.4 procurement_request_items

```text
id uuid pk
pr_id uuid fk procurement_requests.id
item_id uuid nullable fk inventory_items.id
description text
quantity numeric(14,2)
unit varchar
estimated_unit_cost numeric(14,2)
sort_order int default 0
created_at
updated_at
```

### 12.5 rfqs

```text
id uuid pk
rfq_no varchar unique
project_id uuid fk projects.id
pr_id uuid nullable fk procurement_requests.id
due_date date
terms text nullable
status varchar
created_at
updated_at
```

### 12.6 rfq_items

```text
id uuid pk
rfq_id uuid fk rfqs.id
description text
quantity numeric(14,2)
unit varchar
sort_order int default 0
```

### 12.7 supplier_quotations

```text
id uuid pk
quotation_no varchar
rfq_id uuid fk rfqs.id
supplier_id uuid fk suppliers.id
quotation_date date
valid_until date nullable
total_amount numeric(14,2) default 0
status varchar
attachment_id uuid nullable fk attachments.id
created_at
updated_at
```

### 12.8 supplier_quotation_items

```text
id uuid pk
supplier_quotation_id uuid fk supplier_quotations.id
rfq_item_id uuid nullable fk rfq_items.id
description text
quantity numeric(14,2)
unit varchar
unit_price numeric(14,2)
total_price numeric(14,2)
```

### 12.9 purchase_orders

```text
id uuid pk
po_no varchar unique
project_id uuid fk projects.id
supplier_id uuid fk suppliers.id
pr_id uuid nullable fk procurement_requests.id
rfq_id uuid nullable fk rfqs.id
quotation_id uuid nullable fk supplier_quotations.id
po_date date
delivery_date date nullable
payment_terms text nullable
status varchar
total_amount numeric(14,2)
approved_by uuid nullable fk users.id
approved_at timestamptz nullable
created_at
updated_at
deleted_at
```

### 12.10 purchase_order_items

```text
id uuid pk
po_id uuid fk purchase_orders.id
item_id uuid nullable fk inventory_items.id
description text
quantity numeric(14,2)
unit varchar
unit_price numeric(14,2)
total_price numeric(14,2)
received_quantity numeric(14,2) default 0
```

### 12.11 goods_receipts

```text
id uuid pk
gr_no varchar unique
po_id uuid fk purchase_orders.id
project_id uuid fk projects.id
supplier_id uuid fk suppliers.id
received_date date
received_by uuid fk users.id
status varchar
note text nullable
posted_to_stock_at timestamptz nullable
created_at
updated_at
```

### 12.12 goods_receipt_items

```text
id uuid pk
gr_id uuid fk goods_receipts.id
po_item_id uuid fk purchase_order_items.id
item_id uuid nullable fk inventory_items.id
warehouse_id uuid nullable fk warehouses.id
received_quantity numeric(14,2)
accepted_quantity numeric(14,2)
rejected_quantity numeric(14,2) default 0
note text nullable
```

### 12.13 supplier_invoices

```text
id uuid pk
invoice_no varchar
supplier_id uuid fk suppliers.id
po_id uuid nullable fk purchase_orders.id
invoice_date date
due_date date nullable
total_amount numeric(14,2)
status varchar
attachment_id uuid nullable fk attachments.id
created_at
updated_at
```

## 13. BOQ

### 13.1 boqs

```text
id uuid pk
boq_no varchar unique
project_id uuid fk projects.id
reference_type varchar nullable
reference_id uuid nullable
prepared_by uuid fk users.id
boq_date date
status varchar
estimated_total numeric(14,2) default 0
actual_total numeric(14,2) default 0
note text nullable
created_at
updated_at
deleted_at
```

### 13.2 boq_items

```text
id uuid pk
boq_id uuid fk boqs.id
work_category varchar nullable
description text
item_id uuid nullable fk inventory_items.id
quantity numeric(14,2)
unit varchar
unit_cost numeric(14,2)
labor_cost numeric(14,2) default 0
total_cost numeric(14,2)
source_type varchar
sort_order int default 0
```

### 13.3 boq_approvals

```text
id uuid pk
boq_id uuid fk boqs.id
approver_id uuid fk users.id
approval_status varchar
approved_at timestamptz nullable
note text nullable
created_at
```

### 13.4 boq_templates

```text
id uuid pk
project_id uuid nullable fk projects.id
template_name varchar
category_id uuid nullable
is_active boolean default true
created_at
updated_at
```

### 13.5 boq_template_items

```text
id uuid pk
boq_template_id uuid fk boq_templates.id
description text
item_id uuid nullable fk inventory_items.id
quantity numeric(14,2)
unit varchar
unit_cost numeric(14,2)
labor_cost numeric(14,2) default 0
sort_order int default 0
```

## 14. Utility

### 14.1 utility_meters

```text
id uuid pk
meter_code varchar unique
project_id uuid fk projects.id
building_id uuid nullable fk buildings.id
unit_id uuid nullable fk units.id
meter_type varchar
meter_no varchar
status varchar
installed_at date nullable
created_at
updated_at
deleted_at
```

meter_type:

```text
electricity
water
gas
solar
generator
btu
```

### 14.2 utility_billing_periods

```text
id uuid pk
project_id uuid fk projects.id
period_code varchar
start_date date
end_date date
status varchar
created_at
updated_at
```

### 14.3 utility_meter_readings

```text
id uuid pk
meter_id uuid fk utility_meters.id
billing_period_id uuid fk utility_billing_periods.id
previous_reading numeric(14,3)
current_reading numeric(14,3)
usage_amount numeric(14,3)
reading_date date
reader_id uuid fk users.id
photo_attachment_id uuid nullable fk attachments.id
is_abnormal boolean default false
note text nullable
created_at
updated_at
```

Unique:

```text
unique(meter_id, billing_period_id)
```

### 14.4 utility_alerts

```text
id uuid pk
meter_id uuid fk utility_meters.id
reading_id uuid nullable fk utility_meter_readings.id
alert_type varchar
severity varchar
message text
status varchar
created_at
resolved_at timestamptz nullable
```

## 15. EIA

### 15.1 eia_conditions

```text
id uuid pk
condition_code varchar unique
project_id uuid fk projects.id
category varchar
title varchar
requirement_detail text
monitoring_frequency varchar
standard_limit text nullable
responsible_user_id uuid nullable fk users.id
status varchar
created_at
updated_at
deleted_at
```

### 15.2 eia_monitoring_plans

```text
id uuid pk
condition_id uuid fk eia_conditions.id
plan_name varchar
frequency_type varchar
start_date date
end_date date nullable
assigned_to uuid nullable fk users.id
status varchar
created_at
updated_at
```

### 15.3 eia_monitoring_points

```text
id uuid pk
project_id uuid fk projects.id
point_code varchar
point_name varchar
location_text text
is_active boolean default true
created_at
updated_at
```

### 15.4 eia_readings

```text
id uuid pk
condition_id uuid fk eia_conditions.id
monitoring_plan_id uuid nullable fk eia_monitoring_plans.id
monitoring_point_id uuid nullable fk eia_monitoring_points.id
reading_date date
parameter varchar
value numeric(14,4) nullable
value_text varchar nullable
unit varchar nullable
standard_limit varchar nullable
result varchar
inspector_id uuid nullable fk users.id
lab_name varchar nullable
note text nullable
created_at
updated_at
```

### 15.5 eia_non_compliances

```text
id uuid pk
eia_reading_id uuid fk eia_readings.id
severity varchar
description text
corrective_action_status varchar
work_order_id uuid nullable fk work_orders.id
created_at
updated_at
closed_at timestamptz nullable
```

## 16. Daily Log

### 16.1 daily_log_templates

```text
id uuid pk
project_id uuid nullable fk projects.id
template_name varchar
log_type varchar
frequency varchar
is_active boolean default true
created_at
updated_at
```

### 16.2 daily_log_template_items

```text
id uuid pk
template_id uuid fk daily_log_templates.id
item_label varchar
result_type varchar
is_required boolean default true
requires_photo_on_fail boolean default false
create_cm_on_fail boolean default false
sort_order int default 0
created_at
updated_at
```

### 16.3 daily_logs

```text
id uuid pk
log_no varchar unique
project_id uuid fk projects.id
template_id uuid fk daily_log_templates.id
log_date date
shift varchar nullable
area_text text nullable
inspector_id uuid fk users.id
start_at timestamptz nullable
end_at timestamptz nullable
status varchar
summary_status varchar
submitted_at timestamptz nullable
approved_at timestamptz nullable
created_at
updated_at
deleted_at
```

### 16.4 daily_log_items

```text
id uuid pk
daily_log_id uuid fk daily_logs.id
template_item_id uuid fk daily_log_template_items.id
result_value text nullable
result_status varchar nullable
note text nullable
created_at
updated_at
```

### 16.5 daily_log_exceptions

```text
id uuid pk
daily_log_id uuid fk daily_logs.id
daily_log_item_id uuid fk daily_log_items.id
description text
severity varchar
work_order_id uuid nullable fk work_orders.id
status varchar
created_at
updated_at
```

## 17. Attachments

### 17.1 attachments

ตารางกลางสำหรับไฟล์ทุกประเภท

```text
id uuid pk
project_id uuid nullable fk projects.id
file_name varchar
original_file_name varchar
file_path text
storage_driver varchar
mime_type varchar
file_size bigint
file_hash varchar nullable
uploaded_by uuid fk users.id
uploaded_at timestamptz
deleted_at timestamptz nullable
```

Indexes:

```text
idx_attachments_project_uploaded_at
idx_attachments_mime_type
```

## 18. Document / Form / Export

### 18.1 document_templates

```text
id uuid pk
template_code varchar unique
template_name varchar
document_type varchar
file_attachment_id uuid nullable fk attachments.id
is_active boolean default true
created_at
updated_at
```

### 18.2 document_template_versions

```text
id uuid pk
document_template_id uuid fk document_templates.id
version_no int
file_attachment_id uuid fk attachments.id
change_note text nullable
created_by uuid fk users.id
created_at
```

### 18.3 document_number_sequences

```text
id uuid pk
project_id uuid nullable fk projects.id
document_type varchar
prefix_pattern varchar
current_year int nullable
current_month int nullable
current_running int default 0
padding int default 6
reset_policy varchar
created_at
updated_at
```

reset_policy:

```text
never
yearly
monthly
daily
```

### 18.4 export_jobs

```text
id uuid pk
export_no varchar unique
project_id uuid nullable fk projects.id
export_type varchar
source_type varchar
filter_json jsonb
status varchar
requested_by uuid fk users.id
requested_at timestamptz
started_at timestamptz nullable
completed_at timestamptz nullable
failed_at timestamptz nullable
error_message text nullable
file_attachment_id uuid nullable fk attachments.id
expires_at timestamptz nullable
```

### 18.5 form_definitions

ใช้เมื่อระบบต้องรองรับ form builder ในอนาคต

```text
id uuid pk
form_code varchar unique
form_name varchar
module varchar
is_active boolean default true
created_at
updated_at
```

### 18.6 form_fields

```text
id uuid pk
form_definition_id uuid fk form_definitions.id
field_key varchar
field_label varchar
field_type varchar
is_required boolean default false
validation_json jsonb nullable
sort_order int default 0
created_at
updated_at
```

## 19. Reporting

### 19.1 operation_reports

```text
id uuid pk
report_no varchar unique
project_id uuid fk projects.id
report_type varchar
period_start date
period_end date
status varchar
summary text nullable
generated_by uuid nullable fk users.id
generated_at timestamptz nullable
submitted_at timestamptz nullable
approved_at timestamptz nullable
created_at
updated_at
```

report_type:

```text
weekly
monthly
executive
custom
```

### 19.2 operation_report_sections

```text
id uuid pk
operation_report_id uuid fk operation_reports.id
section_key varchar
section_title varchar
content text nullable
sort_order int default 0
created_at
updated_at
```

### 19.3 operation_report_metrics

```text
id uuid pk
operation_report_id uuid fk operation_reports.id
metric_key varchar
metric_label varchar
metric_value numeric(14,4) nullable
metric_text varchar nullable
created_at
```

## 20. Notifications

### 20.1 notifications

```text
id uuid pk
project_id uuid nullable fk projects.id
recipient_user_id uuid fk users.id
notification_type varchar
title varchar
message text
reference_type varchar nullable
reference_id uuid nullable
is_read boolean default false
read_at timestamptz nullable
created_at
```

### 20.2 notification_settings

```text
id uuid pk
project_id uuid nullable fk projects.id
user_id uuid nullable fk users.id
event_key varchar
channel varchar
is_enabled boolean default true
created_at
updated_at
```

channel:

```text
in_app
email
line
sms
push
```

## 21. Audit Logs

### 21.1 audit_logs

```text
id uuid pk
project_id uuid nullable fk projects.id
actor_user_id uuid nullable fk users.id
action varchar
entity_type varchar
entity_id uuid nullable
before_json jsonb nullable
after_json jsonb nullable
ip_address inet nullable
user_agent text nullable
created_at timestamptz
```

Indexes:

```text
idx_audit_entity
idx_audit_actor_created_at
idx_audit_project_created_at
```

## 22. Key Relationships

ความสัมพันธ์หลัก:

```text
projects 1--n buildings
projects 1--n units
projects 1--n tickets
projects 1--n work_orders
projects 1--n equipments

tickets 1--n ticket_comments
tickets 1--n ticket_attachments
tickets 1--n work_orders

work_orders n--1 equipments
work_orders 1--n work_order_pauses
work_orders 1--n work_order_parts
work_orders 1--1 breakdown_events

equipments 1--n equipment_maintenance_history
equipments 1--n equipment_lifecycle_scores
equipments 1--n equipment_replacement_plans

pm_plans n--n equipments via pm_plan_equipments

warehouses n--n inventory_items via stock_balances
inventory_items 1--n stock_movements
work_orders 1--n work_order_parts

procurement_requests 1--n procurement_request_items
rfqs 1--n supplier_quotations
purchase_orders 1--n purchase_order_items
purchase_orders 1--n goods_receipts
goods_receipts 1--n goods_receipt_items

boqs 1--n boq_items

utility_meters 1--n utility_meter_readings

eia_conditions 1--n eia_readings
eia_readings 1--n eia_non_compliances

daily_log_templates 1--n daily_log_template_items
daily_logs 1--n daily_log_items
daily_logs 1--n daily_log_exceptions
```

## 23. Index Strategy

### 23.1 General Indexes

ทุกตารางเอกสารควรมี:

```text
idx_{table}_project_id
idx_{table}_status
idx_{table}_created_at
idx_{table}_project_status_created_at
```

### 23.2 Dashboard Indexes

สำคัญสำหรับ query dashboard:

```text
tickets(project_id, status, created_at)
tickets(project_id, priority, status)
tickets(project_id, sla_due_at)
work_orders(project_id, work_order_type, status)
work_orders(project_id, assigned_to, status)
work_orders(project_id, sla_due_at)
breakdown_events(equipment_id, breakdown_at)
equipments(project_id, status, criticality)
stock_balances(warehouse_id, item_id)
procurement_requests(project_id, status, request_date)
purchase_orders(project_id, status, po_date)
daily_logs(project_id, log_date, status)
```

### 23.3 Search

สำหรับค้นหาข้อความ:

- ใช้ trigram index กับ document no. และชื่ออุปกรณ์ถ้าจำเป็น
- ใช้ PostgreSQL full text search เฉพาะ description/comment ถ้าต้องค้นละเอียด

Extension:

```sql
create extension if not exists pg_trgm;
```

## 24. Enum Strategy

เลือกได้ 2 แนวทาง:

1. ใช้ PostgreSQL enum type
2. ใช้ varchar + check constraint หรือ lookup table

แนะนำ phase แรก:

- ใช้ varchar + check constraint สำหรับ status หลัก
- ใช้ lookup/master table สำหรับ category ที่ admin อาจแก้ไข

เหตุผล:

- เปลี่ยน status ง่ายกว่า enum type
- รองรับ config แยก project ได้

## 25. Soft Delete Policy

ใช้ soft delete กับ:

- users
- projects
- buildings
- units
- equipments
- inventory_items
- suppliers
- templates
- master data

ไม่ควร soft delete:

- audit_logs
- stock_movements
- sla_logs
- notifications
- approval history
- document number sequence

เอกสารที่ออกเลขแล้ว:

- ไม่ควรลบทิ้ง
- ใช้ status `cancelled`
- เก็บ cancelled_by และ cancelled_at ถ้าต้องการ

## 26. Audit Strategy

ต้อง audit:

- Login / logout
- User/role/permission changes
- SLA policy changes
- Ticket status changes
- Work order assignment
- Pause/resume
- Stock movement
- PR/PO/GR approval
- BOQ approval
- Defect/warranty claim status
- Document export
- Report approval

รูปแบบ:

```text
actor_user_id
action
entity_type
entity_id
before_json
after_json
created_at
```

## 27. Document Number Transaction

การออกเลขที่เอกสารต้องทำใน transaction

Pseudo flow:

```text
begin transaction
select sequence row for update
increment current_running
format document_no
insert document
commit
```

ห้าม generate document no. ที่ client

## 28. Import Job Design

ควรมี import job table เพิ่มใน module ที่ import เยอะ หรือใช้กลาง:

```text
import_jobs
- id
- project_id
- import_type
- file_attachment_id
- status
- total_rows
- success_rows
- failed_rows
- error_file_attachment_id
- requested_by
- started_at
- completed_at
- created_at
```

ถ้าต้องการกลางมากขึ้น:

```text
import_job_rows
- id
- import_job_id
- row_no
- status
- error_message
- raw_json
```

## 29. Migration Plan

### Phase 1 Migration

- users
- roles
- permissions
- role_permissions
- user_roles
- projects
- buildings
- floors
- units
- ticket_requester_policies
- ticket_categories
- tickets
- ticket_comments
- attachments
- ticket_attachments
- work_orders
- sla_policies
- sla_logs
- work_calendars
- holidays
- notifications
- audit_logs

### Phase 2 Migration

- equipments
- equipment_categories
- equipment_maintenance_history
- equipment_lifecycle_profiles
- pm_plans
- pm_plan_equipments
- pm_checklists
- pm_checklist_items
- work_order_checklist_results
- breakdown_events
- breakdown_root_causes
- daily_log_templates
- daily_log_template_items
- daily_logs
- daily_log_items

### Phase 3 Migration

- work_order_pauses
- daily_log_exceptions
- equipment_lifecycle_scores
- equipment_replacement_plans
- import_jobs
- import_job_rows

### Phase 4 Migration

- inventory_categories
- inventory_items
- warehouses
- stock_balances
- stock_movements
- work_order_parts
- suppliers
- supplier_contacts
- procurement_requests
- procurement_request_items
- rfqs
- rfq_items
- supplier_quotations
- supplier_quotation_items
- purchase_orders
- purchase_order_items
- goods_receipts
- goods_receipt_items
- boqs
- boq_items
- boq_approvals
- document_templates
- document_number_sequences
- export_jobs

### Phase 5 Migration

- utility_meters
- utility_billing_periods
- utility_meter_readings
- utility_alerts
- eia_conditions
- eia_monitoring_plans
- eia_monitoring_points
- eia_readings
- eia_non_compliances
- operation_reports
- operation_report_sections
- operation_report_metrics
- defect_claims
- warranty_contracts
- warranty_contract_items

### Phase 6 Migration

- form_definitions
- form_fields
- form_versions
- form_permissions
- document_template_versions
- document_template_variables
- document_exports
- document_export_files
- document_approvals
- document_revisions
- archive tables if needed

## 30. Seed Data

### 30.1 Required Seed

- roles
- permissions
- role_permissions
- default project if needed
- ticket categories
- equipment categories
- breakdown root causes
- default SLA policies
- default requester policy
- default document number sequences
- default document templates metadata

### 30.2 Ticket Categories Seed

```text
electrical
plumbing
hvac
internet
lift
structure
cleaning
security
fa_system
cctv
access_control
generator
fire_pump
lighting
sanitary
other
```

### 30.3 Permissions Seed Pattern

ใช้ pattern:

```text
{module}.view
{module}.create
{module}.update
{module}.submit
{module}.approve
{module}.close
{module}.cancel
{module}.export
```

## 31. Reporting / Analytics Tables

Phase แรก query ตรงจาก transactional tables ได้

ถ้าข้อมูลเยอะขึ้น ควรเพิ่ม materialized views:

```text
mv_dashboard_ticket_summary
mv_dashboard_sla_summary
mv_pm_compliance_monthly
mv_breakdown_downtime_monthly
mv_stock_balance_summary
mv_procurement_spending_monthly
mv_equipment_lifecycle_summary
```

Refresh strategy:

- Dashboard critical: refresh every 5-15 minutes
- Monthly report: refresh on demand
- Export: use snapshot at generated_at

## 32. Archive Strategy

ถ้าระบบใช้งานหลายปี:

- ticket / work order เกิน 3-5 ปีอาจ archive
- audit log เก็บตาม policy องค์กร
- attachment ใหญ่ เช่น video ควรมี lifecycle storage policy
- export files ควรหมดอายุและลบตาม `expires_at`

## 33. Backup Strategy

Production:

- Daily full backup
- Point-in-time recovery ถ้าใช้ managed PostgreSQL
- Retain backup อย่างน้อย 30 วัน
- Monthly archive backup 12 เดือน
- ทดสอบ restore เป็นรอบ

Local:

- `pg_dump` ตาม schedule
- backup attachment storage แยกด้วย

## 34. Security

ฐานข้อมูลควรคุม:

- ห้ามเก็บ password plain text
- ใช้ password_hash เท่านั้น
- จำกัด DB user ตาม environment
- production DB ไม่ควรใช้ superuser application account
- sensitive data export ต้อง audit
- attachment download ต้องตรวจ permission

ถ้าใช้ Row Level Security ในอนาคต:

- ใช้ project_id เป็น scope หลัก
- user project membership เป็น policy source

## 35. Open Questions

ประเด็นที่ต้องตัดสินใจก่อน implement:

1. [ตัดสินใจแล้ว] จะใช้ UUID ทุกตารางหรือใช้ bigint ในบางตาราง log ขนาดใหญ่: ใช้ UUID สำหรับ business tables และใช้ bigint ได้ใน append-only/high-volume log table
2. [ตัดสินใจแล้ว] ต้องเพิ่ม `organizations` ตั้งแต่แรกหรือใช้ `projects` ก่อน: เพิ่ม `organizations` ตั้งแต่ schema แรก แต่ MVP ใช้ single default organization
3. [ตัดสินใจแล้ว] จะใช้ hard-coded form schema หรือเตรียม form builder: MVP ใช้ hard-coded form schema และให้ form builder เป็น phase หลัง MVP
4. [ตัดสินใจแล้ว] จะใช้ PostgreSQL enum หรือ varchar/check constraint: ใช้ `varchar` ร่วมกับ check constraint หรือ application-level constants เป็น default
5. [ตัดสินใจแล้ว] Attachment video จะเก็บ local, S3 หรือ MinIO: ใช้ storage abstraction แบบ S3-compatible; on-premise ใช้ MinIO, cloud ใช้ S3-compatible provider, local dev ใช้ local storage ได้
6. [ตัดสินใจแล้ว] ต้องเข้ารหัสข้อมูล sensitive field เพิ่มเติมหรือไม่: MVP ยังไม่ทำ application-level field encryption เป็น default; ใช้ TLS, hashing และ database/storage encryption at rest
7. [ตัดสินใจแล้ว] Audit log ต้องเก็บ before/after ทุก field หรือเฉพาะ field สำคัญ: เก็บ changed fields before/after สำหรับ entity/action สำคัญ และ redact sensitive fields
8. [ตัดสินใจแล้ว] Report จะ query สดหรือใช้ materialized views ตั้งแต่แรก: MVP ใช้ live query + index ก่อน และเพิ่ม materialized views เมื่อข้อมูล/รายงานพิสูจน์ว่าจำเป็น
9. [ตัดสินใจแล้ว] ต้องรองรับ ERP/accounting integration ตั้งแต่ phase แรกหรือไม่: ไม่รองรับใน MVP
10. [ตัดสินใจแล้ว] ข้อมูลเก่าต้อง migrate จาก Excel หรือระบบเดิมหรือไม่: ไม่มี bulk migration เป็น default ใน MVP; รองรับ import template เฉพาะข้อมูลเริ่มต้นที่จำเป็น

รายละเอียด decision อยู่ใน `Decision Log.md` หัวข้อ `2026-06-13: Backend, Database และ File Storage Decisions`
