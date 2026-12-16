# แบบจำลองฐานข้อมูล — ร่าง Phase 04

เอกสารนี้เป็นแบบจำลองเชิงแนวคิด ยังไม่มี migrations ฐานข้อมูล หรือ policy ที่ทดสอบแล้ว อ้างอิง [SRS](SRS.md) และ [ARCHITECTURE](ARCHITECTURE.md) ชื่อ ตาราง คีย์ และชนิดข้อมูลเป็นข้อเสนอ ต้องตรวจร่วมกับข้อกำหนดที่เจ้าของยืนยันก่อนสร้างจริง

## ความสัมพันธ์หลัก

```mermaid
erDiagram
  BRANCH ||--o{ USER_BRANCH_ROLE : grants
  USER ||--o{ USER_BRANCH_ROLE : has
  BRANCH ||--o{ SHIFT : has
  SHIFT ||--o{ SALE : contains
  SALE ||--|{ SALE_LINE : contains
  SALE ||--o{ PAYMENT : records
  SALE_LINE }o--|| MENU_ITEM : refers
  MENU_ITEM ||--o{ RECIPE_VERSION : has
  RECIPE_VERSION ||--|{ RECIPE_LINE : contains
  INVENTORY_ITEM ||--o{ RECIPE_LINE : used_in
  INVENTORY_ITEM ||--o{ STOCK_MOVEMENT : moves
  SUPPLIER ||--o{ PURCHASE_ORDER : supplies
  PURCHASE_ORDER ||--o{ GOODS_RECEIPT : receives
  EMPLOYEE ||--o{ ATTENDANCE : records
  PAYROLL_RUN ||--o{ PAYROLL_ITEM : contains
  INVESTOR ||--o{ OWNERSHIP_PERIOD : holds
  DIVIDEND_RUN ||--o{ DIVIDEND_ALLOCATION : contains
```

แผนภาพแสดงเพียงความสัมพันธ์หลัก ไม่ใช่ schema ครบถ้วน cardinality รายละเอียดต้องตรวจทานเมื่อกำหนด workflow แล้ว

## กลุ่มข้อมูลที่เสนอ

| กลุ่ม | entities ตัวอย่าง | หลักการและข้อจำกัด |
|---|---|---|
| องค์กร/สิทธิ์ | branch, user_profile, role, permission, user_branch_role | ผูกสิทธิ์สาขาและระยะเวลาที่มีผล; ผู้ใช้หลายบทบาท; auth identity อ้างอิงอย่างปลอดภัย |
| เมนู/สูตร | menu_item, menu_price, recipe_version, recipe_line, unit, unit_conversion | ราคาและสูตรมีช่วงเวลาที่มีผล; บรรทัดขาย snapshot ราคา/ชื่อและสูตรที่ใช้; ห้ามช่วงเวลาทับซ้อนตามขอบเขตที่กำหนด |
| คลัง/จัดซื้อ | inventory_item, inventory_lot, stock_movement, supplier, purchase_order, purchase_order_line, goods_receipt, receipt_line | movement แบบเพิ่ม/ลดพร้อมเหตุผลและเอกสารต้นทาง; คงเหลือคำนวณหรือเก็บ projection ที่กระทบยอดได้; ล็อตและหน่วยรอยืนยัน |
| ขาย | shift, sale, sale_line, payment, refund, sale_adjustment | สาขา กะ เวลาจริง business date สถานะ ผู้บันทึก; คืน/แก้ไขเชื่อมต้นฉบับ ไม่ลบการเงินที่อนุมัติ |
| บุคลากร | employee, employment, attendance, payroll_run, payroll_item, payroll_payment | แยก employment จาก investor; จำกัดสิทธิ์ข้อมูลเงินเดือน; สถานะ run, approval และ payment แยกกัน |
| การเงิน | financial_entry, financial_entry_line, account, accounting_period, reconciliation | แยกประเภทขาย เงินลงทุน เงินกู้ ปันผล และกระแสเงินสด; รูปแบบบัญชีและความต้องการ double-entry รอยืนยัน |
| นักลงทุน/ปันผล | investor, investment_transaction, ownership_period, dividend_run, dividend_allocation, dividend_payment | ประวัติหุ้นตามวันมีผล; snapshot ฐานคำนวณและสิทธิ์เมื่ออนุมัติ; จ่ายแยกจากการอนุมัติและป้องกันจ่ายซ้ำ |
| ควบคุม | idempotency_request, approval, audit_event, attachment_metadata, outbox | scope key + payload hash + ผลลัพธ์; audit และ attachment ไม่บรรจุ secrets; outbox สำหรับงานภายนอก |

## กฎความถูกต้องและประวัติ

- ใช้ UUID เป็นคีย์เมื่อเหมาะสม foreign keys, NOT NULL, CHECK, UNIQUE และ indexes ตาม query จริง กำหนด `branch_id` ในข้อมูลที่แยกสาขา และใช้ composite foreign keys/constraints เพื่อป้องกันการอ้างข้ามสาขา มิใช่พึ่ง UI เพียงอย่างเดียว
- เงินใช้ PostgreSQL `numeric` และจำนวนใช้ชนิด exact ที่เหมาะสม precision, scale, กฎปัดเศษ และหน่วยต้องยืนยันก่อน migration; ไม่มี floating point สำหรับการคำนวณเงิน
- เวลาเหตุการณ์ใช้ `timestamptz`; บันทึก business date และการตั้งค่าที่มีผลแยกต่างหาก ใช้ Asia/Bangkok ในการแสดงผล ขอบเขตวันธุรกิจและวิธีจัดการกะข้ามคืนรอยืนยัน
- เอกสารที่อนุมัติแล้วใช้ reversal/adjustment เชื่อมรายการเดิม เก็บผู้ทำ เวลา เหตุผล และผู้อนุมัติ; ห้ามแก้ยอดย้อนหลังโดยไร้ร่องรอย สร้าง state transition ที่ตรวจฝั่ง server
- บังคับ idempotency ด้วย unique constraint ตาม scope และ payload hash ใน transaction เดียวกับผลธุรกรรม; ล็อกหรือใช้ isolation ที่เหมาะสมป้องกันการแข่งขันของยอดและการอนุมัติ และทดสอบ concurrent requests
- หุ้น/ราคา/สูตรที่มีผลตามเวลา ต้องมีกฎ non-overlap และวิธีคำนวณวันที่สิ้นสุดที่ชัดเจน; ปันผลบันทึก snapshot เพื่อไม่ให้การเปลี่ยนข้อมูลภายหลังเขียนทับผลที่อนุมัติ

## แนวทางสิทธิ์และทดสอบ

เปิด RLS สำหรับทุกตารางที่เปิดผ่าน API รวมตารางลูก และจำกัด privileges โดยปริยาย ตรวจทั้ง `USING` และ `WITH CHECK` ตามชนิด operation; ตรวจการอ้างอิงข้ามสาขาและสิทธิ์เฉพาะรายการ Sensitive data ใช้การแยกตาราง/วิวและ grants ที่ตรวจสอบได้ ไม่พึ่งการซ่อนคอลัมน์ใน UI โดยลำพัง; ตรวจ storage policy และ RPC/privileged functions ด้วย รายละเอียด permission matrix รอเจ้าของอนุมัติ

ก่อน production ต้องทดสอบด้วยข้อมูลสังเคราะห์: ผู้ใช้ไม่มีสิทธิ์และต่างสาขาอ่าน/เขียนไม่ได้; สิทธิ์ถูกเพิกถอนมีผล; คำขอ key เดิมซ้ำและชนพร้อมกันไม่สร้างรายการซ้ำ; rollback เมื่อขั้นตอนกลางล้มเหลว; การคืน/ปรับปรุงตรวจย้อนหลังได้; ข้ามเที่ยงคืนถูกต้อง; สิทธิ์หุ้นย้อนหลังไม่เปลี่ยนผลอนุมัติ; ทดสอบ backup และ restore ทั้งฐานข้อมูลและไฟล์ พร้อมกระทบยอดหลัง restore

## Migration และการกู้คืน

เมื่อข้อกำหนดยืนยันแล้วจึงสร้าง migration แบบ versioned และทดสอบบน dev ที่แยกจาก production: สำรองและทดสอบ restore, ทดสอบ upgrade กับข้อมูลสังเคราะห์ที่แทน schema รุ่นก่อน, ตรวจ RLS/constraints และวางแผน rollback หรือ forward-fix ที่ไม่ทำลายข้อมูล การ rollback โค้ดไม่รับประกัน rollback ข้อมูล; กำหนดขั้นตอนและผู้อนุมัติตามความเสี่ยงก่อนใช้งานจริง
