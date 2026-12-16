# Roadmap — Master V4

สถานะสะท้อนงานที่ตรวจสอบแล้ว ไม่ใช่การยืนยันความพร้อม production เกณฑ์แต่ละขั้นเป็นจุดตรวจตั้งต้น ต้องลงรายละเอียดใน SRS และแผนทดสอบ

| Phase | งาน | สถานะ | เกณฑ์ตรวจรับ |
|---|---|---|---|
| 00 | Account and Cloud Setup | ตรวจเครื่องแล้ว | บัญชีและเครื่องพร้อม; ตรวจสอบเครื่องมือและการเข้าถึง |
| 01 | GitHub Repository Initialization | อ่านและส่ง feature branch ได้ | ยืนยัน repository, main และสิทธิ์ที่จำเป็น |
| 02 | Master Instructions and Project Documentation | รวมเข้า main ผ่าน PR #3 | เอกสารครบ ตรวจความลับและเจ้าของตรวจรับ |
| 03 | Software Requirements Specification | ร่างแล้ว รอตรวจรับ | ข้อกำหนดและคำถามสำคัญได้รับการยืนยัน |
| 04 | System and Database Architecture | รวมเข้า main; แบบรอตรวจรับ | สถาปัตยกรรม สิทธิ์ schema และ migrations ผ่าน review |
| 05 | Application Foundation | รวมเข้า main ผ่าน PR #5 | โครงสร้าง build และทดสอบพื้นฐานทำงาน |
| 06 | Supabase Database and Authentication | บางส่วน; รอ Supabase development และตรวจ RLS | auth, RLS และฐานข้อมูล dev ผ่านการทดสอบ |
| 07 | Cloudflare and CI/CD | CI ผ่าน; ยังไม่เชื่อม Cloudflare | CI/CD และ deployment ที่ได้รับอนุมัติผ่านตรวจสอบ |
| 08 | UI UX and Dashboard | ร่างหน้าภาพรวม รอตรวจทาน | หน้าจอ responsive และ accessibility ผ่านตรวจรับ |
| 09 | Menu Inventory Recipe and Cost | ยังไม่เริ่ม | เมนู สูตร สต็อกและต้นทุนผ่านการทดสอบ |
| 10 | Purchasing and Asset Management | เตรียมสรุปยอดรับบางส่วน; รอฐานข้อมูลและกติกา | จัดซื้อและทรัพย์สินผ่านการทดสอบ |
| 11 | Point of Sale | เตรียมสรุปยอดเบื้องต้น; รอฐานข้อมูลและกติกา | ขาย ชำระเงิน คืน และปิดกะผ่านการทดสอบ |
| 12 | Employee Shift and Attendance | ยังไม่เริ่ม | กะข้ามคืนและเวลาทำงานผ่านการทดสอบ |
| 13 | Payroll | ยังไม่เริ่ม | สูตร อนุมัติและสิทธิ์เงินเดือนผ่านการทดสอบ |
| 14 | Accounting and Cash Flow | ยังไม่เริ่ม | บัญชี กระแสเงินสดและกระทบยอดผ่านการทดสอบ |
| 15 | Investor and Dividend | ยังไม่เริ่ม | หุ้นและปันผลผ่านการตรวจสอบและอนุมัติ |
| 16 | Reports and Analytics | ยังไม่เริ่ม | รายงานและการส่งออกถูกต้องตามสิทธิ์ |
| 17 | PWA Offline and Hardware | ยังไม่เริ่ม | offline sync, conflict และอุปกรณ์จริงผ่านการทดสอบ |
| 18 | Testing and Security | ยังไม่เริ่ม | ผล functional, integration และ security ผ่านเกณฑ์ |
| 19 | Backup and Disaster Recovery | ยังไม่เริ่ม | ทดสอบสำรองและกู้คืนตามเป้าหมาย |
| 20 | Production Release V1.0.0 | ยังไม่เริ่ม | เจ้าของอนุมัติ release หลังตรวจความพร้อม |
| 21 | Continuous Improvement | ยังไม่เริ่ม | ติดตาม feedback ความปลอดภัย ต้นทุน และปรับปรุงผ่าน PR |
