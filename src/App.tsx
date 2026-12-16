import AuthPanel from './auth/AuthPanel'
import { supabase } from './auth/client'

const milestones = [
  { name: 'ข้อกำหนดระบบ', detail: 'รอยืนยันรายละเอียดการดำเนินงาน' },
  { name: 'สถาปัตยกรรมและฐานข้อมูล', detail: 'รอตรวจทานแบบและสิทธิ์การเข้าถึง' },
  { name: 'โครงสร้างแอป', detail: 'กำลังเตรียมพื้นฐานสำหรับการพัฒนา' },
]

export default function App() {
  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <header className="border-b border-emerald-900/10 bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-6 py-5">
          <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-950 text-lg font-bold text-white">C</span>
          <div><p className="font-semibold text-emerald-950">Café &amp; Bar</p><p className="text-xs text-stone-500">Management System</p></div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-14 sm:py-20">
        <p className="text-sm font-semibold tracking-wide text-emerald-800">CAFÉ &amp; BAR MANAGEMENT</p>
        <h1 className="mt-4 max-w-2xl text-3xl font-bold leading-tight text-emerald-950 sm:text-5xl">พื้นที่สำหรับบริหารร้านของคุณ</h1>
        <p className="mt-5 max-w-xl text-base leading-7 text-stone-600">ระบบอยู่ระหว่างการพัฒนา เพื่อรองรับการบริหารคาเฟ่และบาร์ในที่เดียว</p>
        <section aria-labelledby="project-status" className="mt-12 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 id="project-status" className="text-xl font-semibold text-emerald-950">สถานะการเตรียมระบบ</h2>
          <p className="mt-2 text-sm leading-6 text-stone-600">กำลังจัดเตรียมระบบ ยังไม่พร้อมบันทึกข้อมูลหรือใช้งานจริง</p>
          <ul className="mt-6 divide-y divide-stone-100">
            {milestones.map(item => <li key={item.name} className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between"><span className="font-medium">{item.name}</span><span className="text-sm text-stone-600">{item.detail}</span></li>)}
          </ul>
        </section>
        <AuthPanel client={supabase} />
      </main>
    </div>
  )
}
