import { useEffect, useState, type FormEvent } from 'react'
import type { SupabaseClient, Session } from '@supabase/supabase-js'

export default function AuthPanel({ client }: { client: SupabaseClient | null }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(Boolean(client))
  const [busy, setBusy] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!client) return
    let active = true
    let authChanged = false
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, next) => {
      authChanged = true
      if (active) { setSession(next); setLoading(false) }
    })
    void client.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active || authChanged) return
      setSession(data.session)
      if (sessionError) setError('ไม่สามารถตรวจสอบสถานะการเข้าสู่ระบบได้')
      setLoading(false)
    }).catch(() => {
      if (active && !authChanged) { setError('ไม่สามารถตรวจสอบสถานะการเข้าสู่ระบบได้'); setLoading(false) }
    })
    return () => { active = false; subscription.unsubscribe() }
  }, [client])

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!client || busy) return
    setBusy(true); setError('')
    try {
      const { error: signInError } = await client.auth.signInWithPassword({ email, password })
      if (signInError) setError('เข้าสู่ระบบไม่สำเร็จ โปรดตรวจสอบข้อมูลหรือลองอีกครั้ง')
      else setPassword('')
    } catch { setError('เข้าสู่ระบบไม่สำเร็จ โปรดลองอีกครั้ง') }
    finally { setBusy(false) }
  }

  async function signOut() {
    if (!client || busy) return
    setBusy(true); setError('')
    try {
      const { error: signOutError } = await client.auth.signOut()
      if (signOutError) setError('ออกจากระบบไม่สำเร็จ โปรดลองอีกครั้ง')
    } catch { setError('ออกจากระบบไม่สำเร็จ โปรดลองอีกครั้ง') }
    finally { setBusy(false) }
  }

  return <section aria-labelledby="auth-title" className="mt-8 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
    <h2 id="auth-title" className="text-xl font-semibold text-emerald-950">เข้าสู่ระบบ</h2>
    {!client ? <p className="mt-3 text-sm text-stone-600">ยังไม่ได้ตั้งค่าการเชื่อมต่อสำหรับการพัฒนา</p>
      : loading ? <p className="mt-3" role="status">กำลังตรวจสอบสถานะ…</p>
      : session ? <div className="mt-4"><p>เข้าสู่ระบบแล้ว</p><button className="mt-4 rounded-lg bg-emerald-950 px-4 py-2 text-white disabled:opacity-50" type="button" disabled={busy} onClick={signOut}>ออกจากระบบ</button></div>
      : <form onSubmit={signIn} className="mt-4 max-w-md space-y-4">
          <label className="block text-sm font-medium">อีเมล<input className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required /></label>
          <label className="block text-sm font-medium">รหัสผ่าน<input className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required /></label>
          <button className="rounded-lg bg-emerald-950 px-4 py-2 text-white disabled:opacity-50" type="submit" disabled={busy}>เข้าสู่ระบบ</button>
        </form>}
    {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
  </section>
}
