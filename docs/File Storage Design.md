# File Storage Design

เอกสารนี้เป็นแบบออกแบบการจัดการไฟล์และการจัดเก็บไฟล์ของ Maintix สำหรับ attachment, รูปภาพ, วิดีโอ, เอกสาร, template, import/export file และ generated report

## 1. Goals

ระบบไฟล์ต้องรองรับ:

- รูปภาพแจ้งซ่อม ก่อน/หลังซ่อม
- วิดีโอแจ้งซ่อม
- เอกสารแนบ PDF, DOCX, XLSX, CSV
- Daily Log attachment
- PM/CM/BM attachment
- Defect & Warranty evidence
- Stock / Procurement / BOQ document
- EIA lab report
- Utility meter photo
- Document template
- Generated documents
- Export jobs
- Import files และ error files

เป้าหมาย:

- เก็บไฟล์ได้ทั้ง local และ production
- แยก metadata ใน database ออกจาก binary file
- ตรวจ permission ก่อน download ทุกครั้ง
- รองรับไฟล์ขนาดใหญ่ เช่น video
- รองรับ file retention และ cleanup
- backup ได้
- audit การเข้าถึงไฟล์สำคัญได้

## 2. Storage Driver

รองรับ storage driver:

```text
local
s3
minio
```

Config ตัวอย่าง:

```env
STORAGE_DRIVER=local
STORAGE_LOCAL_ROOT=/app/storage

S3_BUCKET=maintix
S3_REGION=ap-southeast-1
S3_ENDPOINT=
S3_ACCESS_KEY=
S3_SECRET_KEY=
S3_FORCE_PATH_STYLE=false
```

Local ใช้สำหรับ:

- development
- local installation
- on-premise server

S3/MinIO ใช้สำหรับ:

- production
- scale หลาย instance
- backup/lifecycle policy

## 3. Database Metadata

ตารางกลาง:

```text
attachments
```

Columns:

```text
id uuid pk
project_id uuid nullable
file_name varchar
original_file_name varchar
file_path text
storage_driver varchar
bucket varchar nullable
mime_type varchar
file_extension varchar
file_size bigint
file_hash varchar nullable
file_category varchar
visibility varchar
uploaded_by uuid
uploaded_at timestamptz
scan_status varchar
processing_status varchar
metadata_json jsonb nullable
deleted_at timestamptz nullable
```

file_category:

```text
image
video
document
spreadsheet
template
export
import
thumbnail
other
```

visibility:

```text
private
project
public_link
temporary
```

scan_status:

```text
pending
clean
infected
skipped
failed
```

processing_status:

```text
pending
processing
ready
failed
not_required
```

## 4. Attachment Link Tables

ไฟล์หนึ่งไฟล์อาจถูกผูกกับหลาย entity ได้ แต่ phase แรกแนะนำใช้ link table แยกตาม module เพื่อ query ง่าย

ตัวอย่าง:

```text
ticket_attachments
defect_claim_attachments
daily_log_attachments
eia_attachments
operation_report_attachments
procurement_attachments
```

รูปแบบ columns:

```text
id uuid pk
{entity}_id uuid
attachment_id uuid fk attachments.id
attachment_type varchar
sort_order int
created_by uuid
created_at timestamptz
```

attachment_type ตัวอย่าง:

```text
before_photo
after_photo
video
evidence
document
quotation
invoice
lab_report
signature
template
export_file
error_file
other
```

## 5. File Path Structure

Path ควรอ่านง่ายและแยกตาม project/module/date

Pattern:

```text
{environment}/{project_code}/{module}/{yyyy}/{mm}/{dd}/{attachment_id}/{safe_file_name}
```

ตัวอย่าง:

```text
prod/PRJ001/tickets/2026/06/11/2f4a.../before-photo.jpg
prod/PRJ001/work-orders/2026/06/11/7a2d.../repair-video.mp4
prod/PRJ001/exports/2026/06/11/a91c.../monthly-report.xlsx
local/PRJ001/imports/2026/06/11/55aa.../equipment-import.xlsx
```

ข้อกำหนด:

- ห้ามใช้ original filename เป็น path หลักโดยตรง
- ต้อง sanitize filename
- ใช้ attachment_id ใน path เพื่อป้องกันชนกัน
- เก็บ original filename ใน database

## 6. File Naming

Stored filename:

```text
{slug}-{timestamp}.{ext}
```

ตัวอย่าง:

```text
before-photo-20260611T145501.jpg
repair-video-20260611T145601.mp4
pm-checklist-20260611T150001.pdf
```

Rules:

- lowercase
- space เป็น hyphen
- ตัด special characters
- จำกัดความยาว filename
- ถ้าไม่มีชื่อ ใช้ `file-{timestamp}.{ext}`

## 7. Allowed File Types

### 7.1 Image

```text
image/jpeg
image/png
image/webp
image/heic
```

Extensions:

```text
jpg
jpeg
png
webp
heic
```

### 7.2 Video

```text
video/mp4
video/quicktime
video/webm
```

Extensions:

```text
mp4
mov
webm
```

### 7.3 Document

```text
application/pdf
application/vnd.openxmlformats-officedocument.wordprocessingml.document
application/msword
application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
text/csv
text/plain
```

Extensions:

```text
pdf
docx
doc
xlsx
csv
txt
```

### 7.4 Blocked Types

ห้าม upload:

```text
exe
bat
cmd
sh
php
js
html
svg ถ้าไม่ได้ sanitize
zip ถ้าไม่ได้ scan
```

หมายเหตุ:

- SVG มีความเสี่ยง XSS ถ้าจะรองรับต้อง sanitize และ serve ด้วย content-disposition attachment
- ZIP ควรปิดใน phase แรก

## 8. File Size Limits

ค่าเริ่มต้น:

```text
image: 10 MB
video: 100 MB
pdf/doc/docx/xlsx: 25 MB
csv import: 20 MB
generated export: 200 MB
```

ปรับได้ผ่าน config:

```env
MAX_IMAGE_SIZE_MB=10
MAX_VIDEO_SIZE_MB=100
MAX_DOCUMENT_SIZE_MB=25
MAX_IMPORT_SIZE_MB=20
MAX_EXPORT_SIZE_MB=200
```

Mobile UX:

- ถ้าวิดีโอใหญ่เกิน ให้แจ้งขนาดสูงสุดก่อน upload
- แสดง upload progress
- รองรับ retry

## 9. Upload Flow

### 9.1 Simple Upload

เหมาะกับไฟล์เล็ก:

```text
client -> API -> storage
API -> create attachment metadata
API -> link attachment to entity
```

### 9.2 Direct Upload

เหมาะกับ production และ video:

```text
client -> request upload URL
API -> create pending attachment
API -> return signed upload URL
client -> upload to S3/MinIO
client -> notify upload completed
API -> validate metadata
API -> mark ready
```

แนะนำ:

- Phase 1 local/simple upload
- Phase production direct upload สำหรับ video และไฟล์ใหญ่

## 10. Download Flow

ทุก download ต้องผ่าน API เพื่อตรวจ permission

Flow:

```text
client -> GET /attachments/:id/download
API -> check permission
API -> check entity access
API -> create signed URL or stream file
API -> audit if sensitive
```

ห้าม expose raw storage path ต่อผู้ใช้

สำหรับ local:

- API stream file

สำหรับ S3/MinIO:

- API return short-lived signed URL

Signed URL lifetime:

```text
default: 5 minutes
export file: 10 minutes
video preview: 15 minutes
```

## 11. Preview & Thumbnail

### 11.1 Image Thumbnail

สร้าง thumbnail:

```text
small: 160px
medium: 640px
large: 1280px
```

เก็บเป็น attachment อีก record หรือเก็บ metadata อ้าง path ก็ได้

แนะนำ phase แรก:

- สร้าง thumbnail สำหรับ image
- เก็บใน `metadata_json.thumbnails`

### 11.2 Video Thumbnail

ควรสร้าง poster frame จากวิดีโอ

```text
video_thumbnail.jpg
duration_seconds
width
height
```

ถ้ายังไม่ทำ video processing:

- แสดง generic video icon
- ให้ download/play ผ่าน signed URL

### 11.3 PDF Preview

Phase แรก:

- แสดง icon + filename
- download/open new tab

Phase หลัง:

- สร้าง preview page แรกเป็น image

## 12. Image / Video Processing

### 12.1 Image

Processing:

- auto orientation
- strip unsafe metadata ถ้าต้องการ
- generate thumbnail
- compress image

### 12.2 Video

Processing:

- validate duration
- generate thumbnail
- optional transcode to mp4
- optional compress

Phase แรก:

- validate mime/size
- store original video
- no heavy transcode

Phase หลัง:

- background job ใช้ FFmpeg

## 13. Virus Scan

Production ควรมี antivirus scan

Options:

- ClamAV
- cloud provider malware scan
- external scan service

Flow:

```text
upload -> scan_status=pending
scan job -> clean/infected/failed
if infected -> block download and notify admin
```

Phase 1:

- scan_status=skipped สำหรับ local

Production:

- scan required สำหรับ document/import
- optional สำหรับ image/video ตาม resource

## 14. Permissions

การเข้าถึงไฟล์ต้องอิงจาก entity ที่ไฟล์ผูกอยู่

ตัวอย่าง:

- ticket attachment: ต้องมีสิทธิ์ดู ticket นั้น
- work order attachment: ต้องมีสิทธิ์ดู work order นั้น
- procurement attachment: ต้องมีสิทธิ์ procurement.view หรือ role ที่เกี่ยวข้อง
- report/export file: requester หรือ role report.view/report.export
- template file: role document_template.manage

Permission examples:

```text
attachment.view
attachment.upload
attachment.delete
attachment.download
attachment.preview
attachment.manage_sensitive
```

ไฟล์ cost/procurement ควรถือเป็น sensitive:

```text
boq
quotation
po
invoice
cost_report
```

## 15. Retention Policy

### 15.1 Operational Attachment

เช่น ticket photo, work order photo:

```text
retain at least 5 years
```

หรืออิงตาม policy ลูกค้า

### 15.2 Export Files

ไฟล์ export ที่สร้างจาก report:

```text
default expire: 7-30 days
```

หลังหมดอายุ:

- ลบ file object
- คง export job record
- set file_attachment_id เป็น expired หรือเก็บ status

### 15.3 Import Files

```text
original import file: 90 days
error file: 90 days
import log: retain
```

### 15.4 Video

เพราะใช้พื้นที่มาก:

- retain ตาม policy
- อาจย้ายไป cold storage หลัง 1 ปี
- ห้ามลบถ้าเกี่ยวกับ claim/legal case

## 16. Cleanup Jobs

Scheduled jobs:

- delete expired export files
- delete orphan pending upload
- delete failed processing temp files
- cleanup thumbnails of deleted attachment
- mark missing file if storage object not found

Orphan pending upload:

```text
pending upload older than 24 hours -> delete metadata and file if exists
```

Soft deleted attachment:

```text
deleted_at set
actual file delete after retention period
```

## 17. Backup

ต้อง backup:

- database metadata
- storage object
- document templates
- generated official documents if required

Local:

- backup `/storage`
- backup database ด้วย `pg_dump`

S3/MinIO:

- enable bucket versioning ถ้าเป็น production
- lifecycle policy
- replicate bucket ถ้าสำคัญ

ข้อควรระวัง:

- backup database อย่างเดียวไม่พอ เพราะไฟล์จริงอยู่ใน storage
- restore test ต้องทดสอบทั้ง database และ file storage

## 18. Security

ข้อกำหนด:

- ห้าม serve private file แบบ public static
- ตรวจ permission ก่อน download/preview
- ใช้ signed URL อายุสั้น
- sanitize filename
- validate mime type จาก file content ไม่ใช่ extension อย่างเดียว
- ตั้ง content-disposition ให้เหมาะสม
- block dangerous file types
- log download ของเอกสาร sensitive
- encrypt at rest ถ้า storage รองรับ
- ใช้ HTTPS เท่านั้นใน production

## 19. API Design

Endpoints:

```text
POST /attachments
POST /attachments/direct-upload/init
POST /attachments/direct-upload/complete
GET /attachments/:id
GET /attachments/:id/preview
GET /attachments/:id/download
DELETE /attachments/:id
POST /attachments/:id/scan
POST /attachments/:id/reprocess
```

Entity link examples:

```text
POST /tickets/:id/attachments
POST /work-orders/:id/attachments
POST /defects/:id/attachments
POST /daily-logs/:id/attachments
POST /procurement/requests/:id/attachments
```

Upload response:

```json
{
  "id": "uuid",
  "fileName": "before-photo-20260611T145501.jpg",
  "originalFileName": "IMG_0012.JPG",
  "mimeType": "image/jpeg",
  "fileSize": 1048576,
  "processingStatus": "ready"
}
```

## 20. Frontend UX

Upload component should support:

- drag and drop on desktop
- camera/gallery on mobile
- multiple files
- progress bar
- retry failed upload
- preview thumbnails
- video icon or thumbnail
- file type validation before upload
- file size validation before upload
- remove file before submit

Attachment card:

```text
thumbnail/icon
file name
file size
uploaded by
uploaded at
status
actions: preview / download / delete
```

Upload states:

```text
queued
uploading
processing
ready
failed
blocked
```

## 21. File Categories by Module

### Ticket

- before photo
- repair video
- document
- after photo

### Work Order / PM / CM / BM

- checklist photo
- before photo
- after photo
- breakdown video
- completion document

### Defect & Warranty

- evidence before
- claim letter
- vendor response
- evidence after
- inspection signature

### Procurement

- quotation
- comparison
- PO document
- delivery note
- invoice
- contract

### BOQ

- BOQ spreadsheet
- cost document
- approval document

### Utility

- meter photo
- billing document

### EIA

- lab report
- monitoring photo
- compliance document

### Daily Log

- inspection photo
- exception photo
- signed log sheet

### Reports

- generated PDF
- generated DOCX
- generated XLSX

## 22. Storage Structure Examples

Ticket:

```text
prod/PRJ001/tickets/2026/06/11/{attachment_id}/before-photo.jpg
prod/PRJ001/tickets/2026/06/11/{attachment_id}/repair-video.mp4
```

Work order:

```text
prod/PRJ001/work-orders/2026/06/11/{attachment_id}/after-photo.jpg
```

Procurement:

```text
prod/PRJ001/procurement/po/2026/06/11/{attachment_id}/po-document.pdf
```

Exports:

```text
prod/PRJ001/exports/monthly-report/2026/06/11/{attachment_id}/monthly-report.xlsx
```

Templates:

```text
prod/system/templates/docx/{attachment_id}/work-order-template.docx
```

## 23. Implementation Phases

### Phase 1

- attachments table
- local storage
- ticket image/video upload
- work order image upload
- basic file validation
- private download via API
- file size limits

### Phase 2

- thumbnail generation
- direct upload for large video
- attachment gallery
- daily log / PM attachment
- export file storage

### Phase 3

- S3/MinIO production storage
- signed URL
- cleanup jobs
- import file/error file management

### Phase 4

- antivirus scan
- video thumbnail
- PDF preview
- storage retention policy
- sensitive document download audit

### Phase 5

- lifecycle/cold storage
- bucket replication
- advanced media processing
- file deduplication by hash

## 24. Open Questions

1. [ตัดสินใจแล้ว] Production จะใช้ S3, MinIO หรือ local server storage: ใช้ storage abstraction แบบ S3-compatible; on-premise ใช้ MinIO เป็น default, cloud ใช้ S3-compatible provider ได้, local server storage ใช้เฉพาะ dev/pilot
2. [ตัดสินใจแล้ว] ต้องจำกัด video duration หรือเฉพาะ file size: จำกัดเฉพาะ file size ใน MVP
3. [ตัดสินใจแล้ว] ต้องบีบอัด video ตั้งแต่ phase แรกหรือไม่: ยังไม่บีบอัด video ใน MVP
4. [ตัดสินใจแล้ว] ต้องใช้ antivirus scan ใน local/on-premise หรือเฉพาะ production: production และ on-premise ต้อง scan ไฟล์เอกสาร/import เป็นอย่างน้อย; local dev ปิดได้
5. [ตัดสินใจแล้ว] Export files ต้องหมดอายุกี่วัน: generated export files หมดอายุ 30 วัน
6. [ตัดสินใจแล้ว] รูป/วิดีโอใน ticket ต้องเก็บกี่ปี: เก็บอย่างน้อย 5 ปีหลัง ticket ปิด เว้นแต่โครงการกำหนดนานกว่า
7. [ตัดสินใจแล้ว] ไฟล์ procurement/invoice ต้อง audit download ทุกครั้งหรือไม่: ต้อง audit download ทุกครั้ง
8. [ตัดสินใจแล้ว] ต้องรองรับ public share link ให้ vendor หรือไม่: ไม่รองรับใน MVP
9. [ตัดสินใจแล้ว] ต้องเข้ารหัสไฟล์ระดับ application เพิ่มเติมหรือใช้ storage encryption เพียงพอ: ใช้ storage encryption at rest เป็น default และยังไม่ทำ application-level file encryption ใน MVP
10. [ตัดสินใจแล้ว] ต้อง migrate ไฟล์จากระบบเดิมหรือไม่: ไม่มี file migration เป็น default ใน MVP; ทำ assessment แยกหากมีระบบเดิมจริง

รายละเอียด decision อยู่ใน `Decision Log.md` หัวข้อ `2026-06-13: Backend, Database และ File Storage Decisions`
