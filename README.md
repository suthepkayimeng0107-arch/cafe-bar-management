# Café & Bar Management System

โครงการวางแผน Web App และ PWA สำหรับบริหารคาเฟ่และบาร์ เริ่มหนึ่งสาขา รองรับหลายสาขาในอนาคต ใช้ภาษาไทยเป็นหลัก เงินบาท และเวลา Asia/Bangkok

ขณะนี้อยู่ใน Phase 08 เตรียมหน้าภาพรวมโดยยังไม่มีข้อมูลร้านจริง ยังไม่มีระบบขาย ฐานข้อมูล หรือการเชื่อมบริการ ดู [สถานะ](PROJECT_STATUS.md), [แผนงาน](ROADMAP.md), [SRS](docs/SRS.md), [สถาปัตยกรรม](docs/ARCHITECTURE.md), [ฐานข้อมูล](docs/DATABASE.md) และ [ประเด็นรอยืนยัน](docs/DECISIONS.md)

## เริ่มพัฒนา

ใช้ Node.js 24 เพื่อรองรับเครื่องมือพัฒนาและทดสอบที่กำหนดไว้ (ตรวจสอบด้วย Node.js 24 ในครั้งนี้)

```sh
npm ci
npm run dev
```

ใช้ `npm test` รันทดสอบ และ `npm run build` ตรวจ TypeScript และสร้างไฟล์ใน `dist/` มีหน้าลงชื่อเข้าใช้ที่เตรียมไว้ แต่ยังไม่ได้ทดสอบกับ Supabase จริง และยังไม่มีฐานข้อมูลหรือ PWA offline ห้ามใช้กับข้อมูลจริง


เทคโนโลยีที่วางแผน: React, TypeScript, Vite, Tailwind CSS, Supabase/PostgreSQL และ Cloudflare พร้อม Vitest และ Playwright รายละเอียดการนำไปใช้ต้องออกแบบและตรวจรับใน Phase ถัดไป

ผู้พัฒนาควรอ่าน [AGENTS.md](AGENTS.md) ก่อนเริ่มงาน ห้ามใส่ secrets หรือข้อมูลจริงใน repository และ SRS และแบบ Phase 04 ยังรอเจ้าของยืนยันก่อนนำไปสร้างระบบ

## Supabase สำหรับ development

สร้างโปรเจกต์ Supabase แยกจาก production ก่อนทดสอบจริง คัดลอก `.env.example` เป็น `.env.local` แล้วใส่ URL และ publishable key ของโปรเจกต์ development ในเครื่องเท่านั้น ค่า `VITE_` ถูกส่งไปยัง browser จึงห้ามใส่ service-role key หรือ secret key ใช้บัญชีทดสอบสังเคราะห์ที่สร้างในโปรเจกต์ development และตรวจนโยบายการสมัคร/อนุญาตผู้ใช้ก่อนเปิดการเข้าถึง หน้านี้ยังไม่ได้บังคับสิทธิ์ธุรกิจหรือพิสูจน์ RLS การเข้าสู่ระบบสำเร็จไม่ได้หมายความว่าได้รับสิทธิ์เข้าถึงข้อมูล

## การตรวจสอบอัตโนมัติ

GitHub Actions ติดตั้ง dependencies ด้วย `npm ci` แล้วรัน `npm test` และ `npm run build` สำหรับ pull request และการเปลี่ยนแปลงบน `main` workflow นี้ไม่ deploy และไม่ต้องใช้ secrets การเชื่อม Cloudflare และการเผยแพร่ต้องดำเนินการแยกภายหลัง
