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

## ทดลอง POS กับ PostgreSQL ในเครื่องพัฒนา

ใช้เฉพาะข้อมูลสังเคราะห์ ไม่ใช่ Supabase หรือระบบ production: server ไม่มีระบบสิทธิ์และห้ามใส่ข้อมูลร้านจริง ต้องมี Docker และพอร์ต `55432` / `55433` ว่าง คำสั่งต่อไปนี้สร้าง container ใหม่บน loopback โดยไม่มี volume; หยุด container แล้วข้อมูลทดลองทั้งหมดจะหาย

```sh
docker run -d --name cafe-pos-demo --rm -p 127.0.0.1:55432:5432 -e POSTGRES_HOST_AUTH_METHOD=trust -e POSTGRES_DB=cafe_pos_demo postgres:17@sha256:2c8b5bd9fc09bfde001dd6a6f7cd19294a20be098d555b64c945a1de8a233a49
CAFE_POS_SYNTHETIC_ONLY=yes npm run dev:pos-api
```

รอให้ PostgreSQL พร้อมก่อนเริ่ม API หาก API เริ่มเร็วเกินไปให้ลองใหม่ จากนั้นเปิดอีก terminal และใช้ `npm run dev` ส่วน **ทดลอง POS กับฐานข้อมูล** และประวัติบิลทดลองปรากฏเฉพาะโหมด development; ราคาและสต็อกเป็นข้อมูลสังเคราะห์ของ server และการชำระเป็นการจำลอง เมื่อเสร็จให้หยุด API และใช้ `docker stop cafe-pos-demo` กับ container ที่สร้างข้างต้นเท่านั้น

ติดตั้ง Chromium สำหรับ Playwright ด้วย `npx playwright install chromium` แล้วใช้ `./tests/pos-db/run.sh` ทดสอบ API และเบราว์เซอร์ใน container แยก สคริปต์จะไม่เริ่มหากพอร์ตทดสอบถูกใช้งาน บิลทดลองที่รอคำตอบจะเก็บรหัสไว้ใน sessionStorage ของแท็บเพื่อ retry หลังรีเฟรช แต่ไม่รับประกันเมื่อปิดแท็บหรือล้างข้อมูลเบราว์เซอร์ การทดสอบนี้ไม่ตรวจ Supabase Auth/RLS, policy ของร้าน หรือบริการภายนอก และไม่รับรองความปลอดภัยสำหรับ production

## ทดสอบ Supabase แบบชั่วคราว

CI ใช้ `tests/supabase-local/run.sh` สร้าง Supabase local แยกและบัญชีสังเคราะห์เพื่อตรวจ signup, sign-in และ RLS ตัวอย่าง จากนั้นลบ stack ของการทดสอบ การรันเองต้องมี Docker, พอร์ต Supabase มาตรฐานว่าง และกำหนด `CAFE_SUPABASE_CLI` เป็น path ของ Supabase CLI ที่ตรวจสอบแล้ว; ต้องมีพื้นที่มากพอสำหรับ image ของ Supabase

การทดสอบนี้ตรวจ policy ตัวอย่างบนตารางชั่วคราว ไม่ใช่ RLS ของข้อมูลร้านหรือยืนยันความปลอดภัย production และไม่ต้องมีบัญชี Supabase จริง
