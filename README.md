# Café & Bar Management System

โครงการวางแผน Web App และ PWA สำหรับบริหารคาเฟ่และบาร์ เริ่มหนึ่งสาขา รองรับหลายสาขาในอนาคต ใช้ภาษาไทยเป็นหลัก เงินบาท และเวลา Asia/Bangkok

ขณะนี้อยู่ใน Phase 05 มีโครงสร้างหน้าเริ่มต้นสำหรับพัฒนา ยังไม่มีระบบขาย ฐานข้อมูล หรือการเชื่อมบริการ ดู [สถานะ](PROJECT_STATUS.md), [แผนงาน](ROADMAP.md), [SRS](docs/SRS.md), [สถาปัตยกรรม](docs/ARCHITECTURE.md), [ฐานข้อมูล](docs/DATABASE.md) และ [ประเด็นรอยืนยัน](docs/DECISIONS.md)

## เริ่มพัฒนา

ใช้ Node.js 24 เพื่อรองรับเครื่องมือพัฒนาและทดสอบที่กำหนดไว้ (ตรวจสอบด้วย Node.js 24 ในครั้งนี้)

```sh
npm ci
npm run dev
```

ใช้ `npm test` รันทดสอบ และ `npm run build` ตรวจ TypeScript และสร้างไฟล์ใน `dist/` แอปยังไม่มีระบบ authentication, ฐานข้อมูล หรือ PWA offline ห้ามใช้กับข้อมูลจริง


เทคโนโลยีที่วางแผน: React, TypeScript, Vite, Tailwind CSS, Supabase/PostgreSQL และ Cloudflare พร้อม Vitest และ Playwright รายละเอียดการนำไปใช้ต้องออกแบบและตรวจรับใน Phase ถัดไป

ผู้พัฒนาควรอ่าน [AGENTS.md](AGENTS.md) ก่อนเริ่มงาน ห้ามใส่ secrets หรือข้อมูลจริงใน repository และ SRS และแบบ Phase 04 ยังรอเจ้าของยืนยันก่อนนำไปสร้างระบบ
