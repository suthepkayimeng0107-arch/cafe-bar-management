import { useState } from 'react'
import AuthPanel from './auth/AuthPanel'
import PosSimulation from './pos/PosSimulation'
import PosDatabaseWorkspace from './pos/PosDatabaseWorkspace'
import SupabasePosExperiment from './pos/SupabasePosExperiment'
import { supabase } from './auth/client'

const indicators = [
  { title: 'ยอดขายรวม', note: 'ยอดขายจากทุกช่วงเวลา', icon: '฿' },
  { title: 'กำไรขั้นต้น', note: 'หลังหักต้นทุนสินค้า', icon: '↗' },
  { title: 'กระแสเงินสด', note: 'เงินเข้าและออก', icon: '↔' },
  { title: 'สินค้าใกล้หมด', note: 'รายการที่ต้องติดตาม', icon: '◫' },
]

export default function App() {
  const [dark, setDark] = useState(false)
  return (
    <div className={`app-shell${dark ? ' theme-dark' : ''}`}>
      <a href="#main" className="skip-link">ข้ามไปยังเนื้อหา</a>
      <aside className="sidebar" aria-label="ข้อมูลระบบ">
        <div className="brand"><span className="brand-icon" aria-hidden="true">C</span><div><strong>Café &amp; Bar</strong><small>MANAGEMENT SYSTEM</small></div></div>
        <div className="sidebar-section"><span className="sidebar-label">พื้นที่ทำงาน</span><div className="nav-active" aria-current="page"><span aria-hidden="true">▦</span> ภาพรวม</div></div>
        <div className="sidebar-bottom"><span className="status-dot" /> ระบบอยู่ระหว่างพัฒนา</div>
      </aside>
      <div className="workspace">
        <header className="topbar"><div><span className="breadcrumb">พื้นที่ทำงาน</span><span className="breadcrumb-separator">/</span><strong>ภาพรวม</strong></div><button className="theme-button" type="button" onClick={() => setDark(!dark)} aria-pressed={dark} aria-label="โหมดมืด">{dark ? '☀' : '☾'} <span>{dark ? 'โหมดสว่าง' : 'โหมดมืด'}</span></button></header>
        <main id="main" className="content">
          <div className="heading-row"><div><p className="eyebrow">ภาพรวมร้าน</p><h1>ยินดีต้อนรับสู่ร้านของคุณ</h1><p className="subtitle">พื้นที่สำหรับติดตามภาพรวมของคาเฟ่และบาร์ในที่เดียว</p></div><span className="preview-badge"><span className="status-dot" /> อยู่ระหว่างพัฒนา</span></div>
          <div className="notice"><span aria-hidden="true">ⓘ</span><p><strong>ข้อมูลยังไม่พร้อมใช้งาน</strong><br />ระบบยังไม่ได้เชื่อมต่อข้อมูลร้าน ตัวเลขจะแสดงเมื่อระบบพร้อมใช้งาน</p></div>
          <section aria-labelledby="summary-title" className="summary"><div className="section-heading"><div><p className="eyebrow">AT A GLANCE</p><h2 id="summary-title">สรุปภาพรวม</h2></div><span className="muted">ข้อมูลร้าน</span></div>
            <div className="metric-grid">{indicators.map(item => <article className="metric" key={item.title}><div className="metric-top"><h3>{item.title}</h3><span className="metric-icon" aria-hidden="true">{item.icon}</span></div><p className="metric-value" aria-label="ยังไม่มีข้อมูล">—</p><p className="muted">{item.note}</p></article>)}</div>
          </section>
          <div className="detail-grid"><section className="panel" aria-labelledby="sales-title"><div className="section-heading"><div><p className="eyebrow">SALES OVERVIEW</p><h2 id="sales-title">ภาพรวมยอดขาย</h2></div><span className="muted">คาเฟ่ &amp; บาร์</span></div><div className="empty-chart"><div className="chart-lines" aria-hidden="true"><i/><i/><i/><i/></div><div className="empty-message"><span className="empty-icon" aria-hidden="true">⌁</span><strong>ยังไม่มีข้อมูลยอดขาย</strong><p>ข้อมูลจะแสดงที่นี่เมื่อเริ่มใช้งานระบบ</p></div></div></section>
          <section className="panel" aria-labelledby="activity-title"><div className="section-heading"><div><p className="eyebrow">KEEP TRACK</p><h2 id="activity-title">สิ่งที่ต้องติดตาม</h2></div></div><div className="empty-activity"><span className="empty-icon" aria-hidden="true">✓</span><strong>ยังไม่สามารถแสดงการแจ้งเตือน</strong><p>การแจ้งเตือนจะแสดงเมื่อเชื่อมต่อข้อมูลร้าน</p></div></section></div>
          <PosSimulation />
          {import.meta.env.DEV && <PosDatabaseWorkspace />}
          <p className="footer-note">กำลังจัดเตรียมระบบ ยังไม่พร้อมบันทึกข้อมูลหรือใช้งานจริง</p>
          <AuthPanel client={supabase} />
          {import.meta.env.DEV && import.meta.env.VITE_SUPABASE_POS_EXPERIMENT === 'true' && /^http:\/\/(127\.0\.0\.1|localhost):54321\/?$/.test(import.meta.env.VITE_SUPABASE_URL ?? '') && supabase && <SupabasePosExperiment client={supabase} />}
        </main>
      </div>
    </div>
  )
}
