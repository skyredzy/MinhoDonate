'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { createClient } from '../../lib/supabase/client';

export default function LoginPage() {
  const [mode, setMode] = useState<'login'|'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [handle, setHandle] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      const supabase = createClient();
      if (mode === 'signup') {
        const cleanHandle = handle.trim().toLowerCase();
        if (!/^[a-z0-9][a-z0-9_-]{2,31}$/.test(cleanHandle)) throw new Error('ชื่อช่องต้องเป็น a-z, 0-9, _ หรือ - จำนวน 3–32 ตัว');
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { handle: cleanHandle, display_name: displayName.trim() || cleanHandle },
            emailRedirectTo: window.location.origin + '/auth/callback',
          },
        });
        if (authError) throw authError;
        if (data.session) window.location.assign('/dashboard');
        else setNotice('สมัครสมาชิกเรียบร้อยแล้ว กรุณาตรวจสอบอีเมลเพื่อยืนยันบัญชีก่อนเข้าสู่ระบบ');
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
        window.location.assign('/dashboard');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'ดำเนินการไม่สำเร็จ กรุณาลองใหม่');
    } finally { setBusy(false); }
  }

  return <main className="auth-page"><section className="auth-card">
    <Link href="/" className="auth-brand"><span className="brand-symbol">M</span> MINHODONATE</Link>
    <span className="section-kicker">CREATOR ACCOUNT</span>
    <h1>{mode === 'login' ? 'เข้าสู่ระบบ' : 'สร้างบัญชีครีเอเตอร์'}</h1>
    <p className="auth-subtitle">จัดการช่องโดเนท บัญชีรับเงิน และ Donation Alert ในที่เดียว</p>
    <div className="auth-tabs"><button type="button" className={mode==='login'?'active':''} onClick={()=>{setMode('login');setError('');setNotice('')}}>เข้าสู่ระบบ</button><button type="button" className={mode==='signup'?'active':''} onClick={()=>{setMode('signup');setError('');setNotice('')}}>สมัครสมาชิก</button></div>
    <form onSubmit={submit}>
      {mode==='signup' && <><label>ชื่อครีเอเตอร์<input required maxLength={60} value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="ชื่อที่แสดงบนหน้าโดเนท"/></label><label>ชื่อช่อง / URL<input required minLength={3} maxLength={32} value={handle} onChange={e=>setHandle(e.target.value.toLowerCase())} placeholder="เช่น gawinminho"/><small>ใช้ตัวอักษรอังกฤษ ตัวเลข _ และ - เท่านั้น</small></label></>}
      <label>อีเมล<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
      <label>รหัสผ่าน<input required type="password" minLength={8} autoComplete={mode==='login'?'current-password':'new-password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="อย่างน้อย 8 ตัวอักษร"/></label>
      {error && <p className="auth-error">{error}</p>}{notice && <p className="auth-notice">{notice}</p>}
      <button className="auth-submit" disabled={busy}>{busy?'กำลังดำเนินการ…':mode==='login'?'เข้าสู่ระบบ':'สมัครสมาชิก'}</button>
    </form>
    <p className="auth-foot">ระบบบัญชีปลอดภัยด้วย Supabase Auth · <Link href="/gawinminho">กลับหน้าโดเนท</Link></p>
  </section></main>;
}
