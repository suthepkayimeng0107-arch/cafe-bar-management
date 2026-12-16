# สถานะโครงการ

- Phase 00: ผู้ใช้แจ้งว่าตั้งค่าบัญชีและ Cloud แล้ว; เครื่อง Cloud, Node.js, npm และ Git ตรวจสอบได้
- Phase 01: repository และการอ่าน GitHub ตรวจสอบแล้ว `origin/main` ตรงกับ commit เริ่มต้น; ส่ง branch และสร้าง PR ได้แล้ว; ยังไม่ได้ยืนยันความเป็น private
- Phase 02: เอกสารรวมเข้า main ผ่าน PR #3 แล้ว
- Phase 03: ร่าง SRS รวมเข้า main ผ่าน PR #3 แล้ว; ขอบเขตและประเด็นเปิดยังรอเจ้าของยืนยัน
- Phase 04: ร่างสถาปัตยกรรมและแบบจำลองข้อมูลรวมเข้า main ผ่าน PR #4 แล้ว; ข้อกำหนดยังรอทบทวน
- Phase 05: โครงสร้าง React/Vite รวมเข้า main ผ่าน PR #5 แล้ว
- Phase 06: เตรียม client และหน้าลงชื่อเข้าใช้ ทดสอบด้วย mock; ยังไม่มี Supabase development จึงยังไม่ตรวจ authentication จริง ฐานข้อมูล หรือ RLS
- Phase 07: เพิ่ม workflow ตรวจ test และ build; ยังไม่เชื่อม Cloudflare หรือ deploy และรอผล CI บน GitHub
- Phase 08–21: ยังไม่เริ่ม

มีหน้าเริ่มต้นและการทดสอบพื้นฐาน ยังไม่มีระบบธุรกิจ ฐานข้อมูล Supabase หรือการ deploy Cloudflare รายการคำถามสำหรับเจ้าของอยู่ใน [DECISIONS](docs/DECISIONS.md) เอกสารเก่ามีหมายเลข Phase ต่างกัน ให้ใช้ Master V4 เป็นหลัก
