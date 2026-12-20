'use client';

import { useEffect, useRef, useState } from 'react';
import { upload } from '@vercel/blob/client';
import { createClient } from '../../lib/supabase/client';

const navItems = [
  { id: 'overview', icon: '▦', label: 'ภาพรวม', mobileLabel: 'สรุป' },
  { id: 'profile', icon: '◎', label: 'โปรไฟล์ครีเอเตอร์', mobileLabel: 'โปรไฟล์' },
  { id: 'channel', icon: '◉', label: 'บัญชีรับเงิน', mobileLabel: 'รับเงิน' },
  { id: 'page', icon: '▤', label: 'ปรับแต่งหน้าโดเนท', mobileLabel: 'หน้าโดเนท' },
  { id: 'accounts', icon: '▣', label: 'บัญชีตรวจสอบสลิป', mobileLabel: 'สลิป' },
  { id: 'history', icon: '↗', label: 'ประวัติการโดเนท', mobileLabel: 'ประวัติ' },
  { id: 'alert', icon: '♫', label: 'Donation Alert / OBS', mobileLabel: 'แจ้งเตือน' },
];
export default function Dashboard() {
  const [active, setActive] = useState('alert');
  const [creatorName, setCreatorName] = useState('Creator');
  const [creatorHandle, setCreatorHandle] = useState('');
  const [creatorBio, setCreatorBio] = useState('');
  const [creatorEmail, setCreatorEmail] = useState('');
  const [profileBusy, setProfileBusy] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileNotice, setProfileNotice] = useState('');
  const [channelId, setChannelId] = useState('');
  const [enabled, setEnabled] = useState({ truemoney: false, promptpay: false, gift: false, bank: false });
  const [accounts, setAccounts] = useState<Array<{id:string;name:string;type:string;masked:string;active:boolean;provider:string}>>([]);
  const [accountSaving, setAccountSaving] = useState(false);
  const [accountNotice, setAccountNotice] = useState('');
  const [modal, setModal] = useState(false);
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountType, setAccountType] = useState('promptpay');
  const [qrScanning, setQrScanning] = useState(false);
  const [qrNotice, setQrNotice] = useState('');
  const [alertName, setAlertName] = useState('GawinMinho');
  const [alertTitle, setAlertTitle] = useState('ขอบคุณที่โดเนท!');
  const [alertDuration, setAlertDuration] = useState('8');
  const [alertTheme, setAlertTheme] = useState('lime');
  const [alertTts, setAlertTts] = useState(true);
  const [alertVoice, setAlertVoice] = useState('siri');
  const [voicePreviewing, setVoicePreviewing] = useState(false);
  const [testSending, setTestSending] = useState(false);
  const testCooldown = useRef<ReturnType<typeof setTimeout> | null>(null);
  const voicePlayer = useRef<HTMLAudioElement | null>(null);
  const [alertSound, setAlertSound] = useState(true);
  const [testAlert, setTestAlert] = useState(false);
  const [testAmount, setTestAmount] = useState('100');
  const [alertStyle, setAlertStyle] = useState('main');
  const [alertPos, setAlertPos] = useState('center');
  const [alertMin, setAlertMin] = useState('5');
  const [alertGif, setAlertGif] = useState('');
  const [alertSoundUrl, setAlertSoundUrl] = useState('');
  const [alertSoundVolume, setAlertSoundVolume] = useState('80');
  const [alertTtsVolume, setAlertTtsVolume] = useState('100');
  const [alertRate, setAlertRate] = useState('1');
  const [alertPitch, setAlertPitch] = useState('1');
  const [readName, setReadName] = useState(true);
  const [readAmount, setReadAmount] = useState(true);
  const [readMessage, setReadMessage] = useState(true);
  const [maxMessageLength, setMaxMessageLength] = useState('200');
  const [alertSaved, setAlertSaved] = useState(false);
  const [uploadError, setUploadError] = useState('');
  useEffect(() => {
    try {
      const savedVoice = window.localStorage.getItem('minhodonate-alert-voice');
      if (savedVoice && ['niwat', 'siri', 'botnoi-smoke', 'botnoi-neo'].includes(savedVoice)) setAlertVoice(savedVoice);
      const saved = window.localStorage.getItem('minhodonate-alert-settings');
      if (saved) {
        const s = JSON.parse(saved);
        if (s.alertTitle) setAlertTitle(s.alertTitle);
        if (s.alertDuration) setAlertDuration(String(s.alertDuration));
        if (s.alertTheme) setAlertTheme(s.alertTheme);
        if (typeof s.alertTts === 'boolean') setAlertTts(s.alertTts);
        if (s.alertVoice && ['niwat','siri','botnoi-smoke','botnoi-neo'].includes(s.alertVoice)) setAlertVoice(s.alertVoice);
        if (typeof s.alertSound === 'boolean') setAlertSound(s.alertSound);
        if (s.alertStyle) setAlertStyle(s.alertStyle);
        if (s.alertPos) setAlertPos(s.alertPos);
        if (s.alertMin !== undefined) setAlertMin(String(s.alertMin));
        if (typeof s.alertGif === 'string' && s.alertGif.startsWith('https://')) setAlertGif(s.alertGif);
        if (typeof s.alertSoundUrl === 'string' && s.alertSoundUrl.startsWith('https://')) setAlertSoundUrl(s.alertSoundUrl);
        if (s.alertSoundVolume !== undefined) setAlertSoundVolume(String(s.alertSoundVolume));
        if (s.alertTtsVolume !== undefined) setAlertTtsVolume(String(s.alertTtsVolume));
        if (s.alertRate !== undefined) setAlertRate(String(s.alertRate));
        if (s.alertPitch !== undefined) setAlertPitch(String(s.alertPitch));
        if (typeof s.readName === 'boolean') setReadName(s.readName);
        if (typeof s.readAmount === 'boolean') setReadAmount(s.readAmount);
        if (typeof s.readMessage === 'boolean') setReadMessage(s.readMessage);
        if (s.maxMessageLength !== undefined) setMaxMessageLength(String(s.maxMessageLength));
      }
    } catch {}
  }, []);
  useEffect(() => {
    let alive = true;
    const supabase = createClient();
    async function loadCreator() {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user) { window.location.replace('/login'); return; }
      if (!alive) return;
      setCreatorEmail(user.email || '');
      const { data: profile } = await supabase.from('creator_profiles').select('handle,display_name,bio').eq('user_id', user.id).maybeSingle();
      if (profile && alive) {
        setCreatorHandle(profile.handle || '');
        setCreatorName(profile.display_name || 'Creator');
        setCreatorBio(profile.bio || '');
      }
      const { data: channel } = await supabase.from('creator_channels').select('id,allow_promptpay,allow_truemoney,allow_gift,allow_bank_transfer').eq('owner_user_id', user.id).maybeSingle();
      if (channel && alive) {
        setChannelId(channel.id);
        setEnabled({ promptpay: !!channel.allow_promptpay, truemoney: !!channel.allow_truemoney, gift: !!channel.allow_gift, bank: !!channel.allow_bank_transfer });
        const { data: savedAccounts } = await supabase.from('creator_payment_accounts').select('id,provider,account_label,account_identifier,is_active').eq('channel_id', channel.id).order('created_at', { ascending: true });
        if (alive && savedAccounts) setAccounts(savedAccounts.map((a:any)=>({id:a.id,name:a.account_label,type:a.provider,masked:a.account_identifier ? '•••• '+String(a.account_identifier).slice(-4) : 'ยังไม่ระบุเลขบัญชี',active:!!a.is_active,provider:a.provider})));
      }
      setProfileBusy(false);
    }
    void loadCreator();
    return () => { alive = false; };
  }, []);

  async function saveCreatorProfile() {
    setProfileSaving(true); setProfileNotice('');
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('กรุณาเข้าสู่ระบบอีกครั้ง');
      const handle = creatorHandle.trim().toLowerCase();
      if (!/^[a-z0-9][a-z0-9_-]{2,31}$/.test(handle)) throw new Error('ชื่อช่องต้องมี 3–32 ตัว และใช้ a-z, 0-9, _ หรือ -');
      const displayName = creatorName.trim();
      if (!displayName || displayName.length > 60) throw new Error('กรุณาระบุชื่อครีเอเตอร์ไม่เกิน 60 ตัวอักษร');
      const { error } = await supabase.from('creator_profiles').update({ handle, display_name: displayName, bio: creatorBio.trim(), updated_at: new Date().toISOString() }).eq('user_id', user.id);
      if (error) throw error;
      const { error: channelError } = await supabase.from('creator_channels').update({ slug: handle, display_name: displayName, updated_at: new Date().toISOString() }).eq('owner_user_id', user.id);
      if (channelError) throw channelError;
      setProfileNotice('บันทึกโปรไฟล์แล้ว');
    } catch (e) {
      setProfileNotice(e instanceof Error ? e.message : 'บันทึกไม่สำเร็จ');
    } finally { setProfileSaving(false); }
  }

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.assign('/login');
  }

  const [testMessage, setTestMessage] = useState('ติดตามมานานแล้วครับ FC มาก ๆ ครับ ใช้งานแบบนี้ต่อไปเรื่อย ๆ นะครับผม');
  const alertStyles = [
    { id: 'main', label: 'Main' }, { id: 'flex', label: 'Flex' }, { id: 'notification', label: 'Notification' },
    { id: 'lower', label: 'Lower third' }, { id: 'chat', label: 'Chat' }, { id: 'big', label: 'Big amount' },
  ];
  const widgetQuery = 'title=' + encodeURIComponent(alertTitle) + '&duration=' + alertDuration + '&theme=' + alertTheme
    + '&tts=' + (alertTts ? '1' : '0') + '&voice=' + alertVoice + '&sound=' + (alertSound ? '1' : '0') + '&style=' + alertStyle + '&pos=' + alertPos
    + '&min=' + (Number(alertMin) || 0) + '&soundVolume=' + alertSoundVolume + '&ttsVolume=' + alertTtsVolume
    + '&rate=' + alertRate + '&pitch=' + alertPitch + '&readName=' + (readName ? '1' : '0') + '&readAmount=' + (readAmount ? '1' : '0')
    + '&readMessage=' + (readMessage ? '1' : '0') + '&maxMessageLength=' + maxMessageLength
    + (alertGif ? '&gif=' + encodeURIComponent(alertGif) : '') + (alertSoundUrl ? '&soundUrl=' + encodeURIComponent(alertSoundUrl) : '');
  const widgetUrl = 'https://minhodonate.vercel.app/overlay/gawinminho?' + widgetQuery;
  const previewSrc = '/overlay/gawinminho?' + widgetQuery.replace(/&min=\d+/, '&min=0') + '&preview=1';
  async function previewVoice() {
    if (voicePreviewing || testSending) return;
    setVoicePreviewing(true);
    const sample = 'สวัสดีครับ ขอบคุณที่สนับสนุน GawinMinho นะครับ';
    const player = new Audio('/api/tts?text=' + encodeURIComponent(sample) + '&voice=' + encodeURIComponent(alertVoice));
    voicePlayer.current = player;
    player.volume = Math.max(0, Math.min(1, Number(alertTtsVolume) / 100));
    player.playbackRate = Math.max(0.5, Math.min(2, Number(alertRate) * Number(alertPitch)));
    const finish = () => { setVoicePreviewing(false); voicePlayer.current = null; };
    player.onended = finish;
    player.onerror = () => { finish(); window.alert('ทดลองเสียงไม่สำเร็จ กรุณาลองใหม่อีกครั้ง'); };
    try { await player.play(); }
    catch { finish(); window.alert('เบราว์เซอร์ไม่สามารถเล่นเสียงตัวอย่างได้'); }
  }

  async function readLocalFile(file: File, kind: 'image' | 'audio', callback: (url: string) => void) {
    setUploadError('');
    const allowed = kind === 'image' ? /^image\/(png|jpeg|gif|webp)$/ : /^audio\/(mpeg|mp3|wav|x-wav|ogg|webm)$/;
    if (!allowed.test(file.type)) { setUploadError(kind === 'image' ? 'รองรับ PNG, JPG, GIF และ WEBP เท่านั้น' : 'รองรับ MP3, WAV, OGG และ WEBM เท่านั้น'); return; }
    if (file.size > 5 * 1024 * 1024) { setUploadError('ไฟล์มีขนาดเกิน 5 MB'); return; }
    try {
      const blob = await upload('donation-alerts/' + file.name, file, {
        access: 'public',
        handleUploadUrl: '/api/alert-media/upload',
        clientPayload: JSON.stringify({ mediaType: kind }),
      });
      callback(blob.url);
    } catch (error) {
      setUploadError(error instanceof Error ? 'อัปโหลดไม่สำเร็จ: ' + error.message : 'อัปโหลดไฟล์ไม่สำเร็จ กรุณาลองใหม่');
    }
  }

  function sendTestDonation() {
    if (testSending || voicePreviewing || typeof BroadcastChannel === 'undefined') return;
    setTestSending(true);
    const channel = new BroadcastChannel('minhodonate-alert');
    channel.postMessage({ donation: {
      name: alertName.trim() || 'ผู้สนับสนุน',
      amount: Math.max(1, Number(testAmount) || 100),
      message: testMessage,
    }});
    channel.close();
    if (testCooldown.current) clearTimeout(testCooldown.current);
    testCooldown.current = setTimeout(() => setTestSending(false), Math.max(10000, Math.min(55000, (Number(alertDuration) || 8) * 1000 + 10000)));
  }
  function resetAlert() {
    setAlertStyle('main'); setAlertPos('center'); setAlertMin('5'); setAlertGif(''); setAlertSoundUrl('');
    setAlertTheme('lime'); setAlertDuration('8'); setAlertTts(true); setAlertSound(true); setAlertVoice('siri');
    setAlertSoundVolume('80'); setAlertTtsVolume('100'); setAlertRate('1'); setAlertPitch('1');
    setReadName(true); setReadAmount(true); setReadMessage(true); setMaxMessageLength('200');
  }

  async function toggle(id: string) {
    if (!channelId) { window.alert('ยังไม่พบช่องรับเงินของบัญชีนี้'); return; }
    const column = id === 'bank' ? 'allow_bank_transfer' : id === 'promptpay' ? 'allow_promptpay' : id === 'gift' ? 'allow_gift' : 'allow_truemoney';
    const next = !enabled[id as keyof typeof enabled];
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { window.alert('กรุณาเข้าสู่ระบบใหม่'); return; }
    const { error } = await supabase.from('creator_channels').update({ [column]: next, updated_at: new Date().toISOString() }).eq('owner_user_id', user.id);
    if (error) { window.alert('บันทึกช่องทางไม่สำเร็จ: ' + error.message); return; }
    setEnabled(previous => ({ ...previous, [id]: next }));
  }

  async function savePaymentAccount() {
    setAccountNotice('');
    if (!channelId) { setAccountNotice('ไม่พบช่องรับเงิน กรุณาออกจากระบบแล้วเข้าสู่ระบบใหม่'); return; }
    const label = accountName.trim();
    const identifier = accountNumber.replace(/\\s+/g, '').trim();
    if (!label || label.length > 80) { setAccountNotice('กรุณากรอกชื่อบัญชีไม่เกิน 80 ตัวอักษร'); return; }
    if (!identifier || identifier.length > 120) { setAccountNotice('กรุณากรอกเลขบัญชีหรือเบอร์วอลเล็ทให้ถูกต้อง'); return; }
    setAccountSaving(true);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('กรุณาเข้าสู่ระบบใหม่');
      const { data, error } = await supabase.from('creator_payment_accounts').insert({ owner_user_id:user.id, channel_id:channelId, provider:accountType, account_label:label, account_name:label, account_identifier:identifier, is_active:true, verification_mode:'manual' }).select('id,provider,account_label,account_identifier,is_active').single();
      if (error) throw error;
      setAccounts(previous=>[...previous,{id:data.id,name:data.account_label,type:data.provider,masked:'•••• '+String(data.account_identifier).slice(-4),active:data.is_active,provider:data.provider}]);
      setAccountName(''); setAccountNumber(''); setAccountType('promptpay'); setModal(false); setAccountNotice('บันทึกบัญชีรับเงินแล้ว');
    } catch (error) { setAccountNotice(error instanceof Error ? error.message : 'บันทึกบัญชีไม่สำเร็จ'); }
    finally { setAccountSaving(false); }
  }

  function parseTlv(data: string) {
    const result: Array<{tag:string;value:string}> = []; let i = 0;
    while (i + 4 <= data.length) {
      const tag = data.slice(i, i + 2); const len = Number(data.slice(i + 2, i + 4));
      if (!Number.isFinite(len) || i + 4 + len > data.length) break;
      result.push({tag, value:data.slice(i + 4, i + 4 + len)}); i += 4 + len;
    }
    return result;
  }

  async function scanPromptPayQr(file?: File) {
    setQrNotice(''); if (!file) return;
    if (!file.type.startsWith('image/')) { setQrNotice('กรุณาเลือกไฟล์รูปภาพ QR Code'); return; }
    setQrScanning(true);
    try {
      const Detector = (window as any).BarcodeDetector;
      if (!Detector) throw new Error('เบราว์เซอร์นี้ยังไม่รองรับการอ่าน QR อัตโนมัติ กรุณาใช้ Chrome หรือ Edge รุ่นล่าสุด');
      const detector = new Detector({formats:['qr_code']}); const bitmap = await createImageBitmap(file);
      try {
        const found = await detector.detect(bitmap); const raw = String(found?.[0]?.rawValue || '').replace(/\s/g, '');
        if (!raw) throw new Error('อ่าน QR ไม่สำเร็จ กรุณาใช้ภาพที่คมชัดและเห็น QR ครบ');
        const merchant = parseTlv(raw).filter(x => Number(x.tag) >= 26 && Number(x.tag) <= 51);
        let value = '';
        for (const account of merchant) {
          const nested = parseTlv(account.value); const aid = nested.find(x=>x.tag==='00')?.value;
          if (aid !== 'A000000677010111' && aid !== 'A000000677010112') continue;
          const target = nested.find(x=>['01','02','03'].includes(x.tag) && x.value);
          if (target) { value = target.value; break; }
        }
        if (!value) throw new Error('พบ QR แต่ไม่พบข้อมูล PromptPay ใน QR นี้');
        if (value.startsWith('0066') && value.length === 13) value = '0' + value.slice(4);
        else if (value.startsWith('66') && value.length === 11) value = '0' + value.slice(2);
        setAccountType('promptpay'); setAccountNumber(value); setQrNotice('อ่าน QR สำเร็จ — กรุณาตรวจสอบเลขที่อ่านได้ก่อนบันทึก');
      } finally { bitmap.close?.(); }
    } catch (error) { setQrNotice(error instanceof Error ? error.message : 'ไม่สามารถอ่าน QR ได้'); }
    finally { setQrScanning(false); }
  }

  async function togglePaymentAccount(id:string, active:boolean) {
    const supabase=createClient();
    const {error}=await supabase.from('creator_payment_accounts').update({is_active:!active,updated_at:new Date().toISOString()}).eq('id',id);
    if(error){window.alert('เปลี่ยนสถานะบัญชีไม่สำเร็จ: '+error.message);return;}
    setAccounts(previous=>previous.map(account=>account.id===id?{...account,active:!active}:account));
  }

  const activeItem = navItems.find(function (item) {
    return item.id === active;
  });
  const title = activeItem ? activeItem.label : 'ภาพรวม';
  return (
    <main className={`admin-app ${active === 'alert' ? 'widget-builder-app' : ''}`}>
    <aside className="admin-sidebar"><a href="/" className="admin-logo"><span className="brand-symbol">M</span><span>MINHODONATE<small>CREATOR CENTER</small></span></a>
      <div className="admin-profile"><div className="admin-avatar">GM</div><div><b>{creatorName}</b><small>{creatorEmail || 'Creator account'}</small></div><span className="profile-dots">•••</span></div>
      <div className="sidebar-label">WORKSPACE</div><nav className="admin-nav">{navItems.map(n=><button key={n.id} onClick={()=>setActive(n.id)} className={active===n.id?'current':''}><span className="nav-icon">{n.icon}</span><span className="nav-label">{n.label}</span><span className="nav-mobile-label">{n.mobileLabel}</span>{active===n.id&&<i/>}</button>)}</nav>
      <div className="sidebar-bottom"><a href={'/' + (creatorHandle || 'gawinminho')} target="_blank">↗ ดูหน้าโดเนทสาธารณะ</a><button className="text-action" onClick={signOut}>ออกจากระบบ</button><div className="sidebar-version">MINHODONATE <span>ACCOUNT</span></div></div>
    </aside>
    <section className="admin-main"><header className="admin-topbar"><a className="builder-brand" href="/dashboard"><span className="brand-symbol">M</span><span>minho<small>donate</small></span></a><nav className="builder-top-nav"><a href="/dashboard">⌂ <span>หน้าหลัก</span></a><a href="/dashboard">▤ <span>แผน</span></a><a href="/gawinminho" target="_blank">◎ <span>หน้าโดเนท</span></a><a href="/dashboard">▣ <span>ร้านค้า</span></a><a href="/dashboard">เพิ่มเติม⌄</a></nav><div className="admin-top-right"><div className="mini-avatar">GM</div><span className="admin-status"><i/> ออนไลน์</span></div></header>
      <div className="admin-content"><div className="page-title-row"><div><span className="section-kicker">CREATOR DASHBOARD</span><h1>{title}</h1><p>จัดการระบบโดเนทและการรับเงินของช่อง GawinMinho</p></div><a className="preview-link" href="/gawinminho" target="_blank">เปิดหน้าโดเนท ↗</a></div>
        <div className="prototype-warning"><span>ⓘ</span><div><b>การตั้งค่าบัญชีและช่องทางบันทึกลงฐานข้อมูลแล้ว</b><p>การรับชำระเงินจริงและการตรวจสอบธุรกรรมยังต้องเชื่อมต่อผู้ให้บริการก่อนเปิดรับเงิน</p></div></div>
        {active==='profile' && <div className="channel-provider-card settings-form"><h2>โปรไฟล์ครีเอเตอร์</h2><p>ข้อมูลบัญชีและ URL สำหรับหน้าโดเนทของคุณ</p><label>อีเมลบัญชี<input readOnly value={creatorEmail}/></label><label>ชื่อครีเอเตอร์<input value={creatorName} onChange={e=>setCreatorName(e.target.value)} maxLength={60}/></label><label>ชื่อช่อง / URL<input value={creatorHandle} onChange={e=>setCreatorHandle(e.target.value.toLowerCase())} maxLength={32}/><small className="block-sub">URL: https://minhodonate.vercel.app/{creatorHandle || 'your-channel'}</small></label><label>คำแนะนำตัว<textarea value={creatorBio} onChange={e=>setCreatorBio(e.target.value)} maxLength={300}/></label><button className="solid-small" onClick={saveCreatorProfile} disabled={profileSaving || profileBusy}>{profileSaving?'กำลังบันทึก…':'บันทึกโปรไฟล์'}</button>{profileNotice && <p className="alert-hint" role="status">{profileNotice}</p>}</div>}
        {active==='channel' && <div className="payment-center">
          <div className="payment-center-top">
            <div className="payment-audience-tabs"><button className="selected" type="button">สตรีมเมอร์ <i>Active</i></button><button type="button" disabled title="ระบบสมาชิกยังอยู่ระหว่างพัฒนา">สมาชิก</button></div>
            <div className="payment-readiness"><span className="readiness-dot"/><b>{[enabled.truemoney,enabled.gift,enabled.promptpay,enabled.bank].filter(Boolean).length} / 4</b><span>ช่องทางที่เปิดใช้งาน</span><small>การเปิดสวิตช์ยังไม่ใช่การยืนยันว่ารับเงินจริงได้</small></div>
          </div>
          <div className="payment-page-heading"><div><span className="section-kicker">PAYMENT SETTINGS</span><h2>บัญชีรับเงิน</h2><p>ตั้งค่าช่องทางที่ผู้ชมสามารถใช้สนับสนุนคุณได้</p></div><span className="payment-account-owner">บัญชี {creatorName}</span></div>
          <section className="payment-provider-card truemoney-feature">
            <div className="payment-provider-heading"><div className="payment-provider-identity"><span className="payment-provider-icon tm">฿</span><div><h3>TrueMoney</h3><p>จัดการ TrueMoney Wallet และซองของขวัญ</p></div></div><span className={accounts.some(a=>a.provider==='truemoney'&&a.active)?'payment-state configured':'payment-state pending'}><i/>{accounts.some(a=>a.provider==='truemoney'&&a.active)?'บันทึกบัญชีแล้ว':'ยังไม่ได้ตั้งค่าบัญชี'}</span></div>
            <div className="payment-benefit"><b>รับผ่าน TrueMoney Wallet</b><span>ค่าธรรมเนียมและสิทธิ์แพลนขึ้นอยู่กับการเชื่อมต่อผู้ให้บริการจริง</span></div>
            <div className="payment-main-toggle"><div><b>เปิดรับเงินผ่าน TrueMoney</b><small>เปิดเพื่อแสดงช่องทางนี้บนหน้าโดเนท เมื่อระบบรับชำระพร้อมใช้งาน</small></div><button type="button" className={enabled.truemoney?'switch on':'switch'} onClick={()=>toggle('truemoney')} aria-label="เปิดหรือปิด TrueMoney Wallet"><i/></button></div>
            <div className="payment-subchannels">
              <div className="payment-subchannel"><span className="payment-sub-icon">฿</span><div><b>ทรูมันนี่ วอลเล็ท</b><small>รับเงินเข้าหมายเลข TrueMoney Wallet</small></div><button type="button" className={enabled.truemoney?'switch on':'switch'} onClick={()=>toggle('truemoney')} aria-label="เปิดหรือปิดทรูมันนี่วอลเล็ท"><i/></button></div>
              <div className="payment-subchannel"><span className="payment-sub-icon">▦</span><div><b>พร้อมเพย์ทรูมันนี่</b><small>แสดงช่องทางเมื่อมีบัญชีและระบบรองรับ</small></div><button type="button" className={enabled.promptpay?'switch on':'switch'} onClick={()=>toggle('promptpay')} aria-label="เปิดหรือปิดพร้อมเพย์"><i/></button></div>
              <div className="payment-subchannel"><span className="payment-sub-icon">🎁</span><div><b>ทรูมันนี่ อั่งเปา</b><small>ใช้หมายเลขวอลเล็ทสำหรับรับซองของขวัญ</small></div><button type="button" className={enabled.gift?'switch on':'switch'} onClick={()=>toggle('gift')} aria-label="เปิดหรือปิดทรูมันนี่อั่งเปา"><i/></button></div>
            </div>
            <div className="payment-card-actions"><button type="button" className="payment-primary-action" onClick={()=>{setAccountType('truemoney');setModal(true)}}>＋ ตั้งค่าบัญชี TrueMoney</button><span>ระบบยังไม่ยืนยันการเชื่อมต่อหรือการโอนเงินจริง</span></div>
          </section>
          <section className="payment-provider-card slip-feature">
            <div className="payment-provider-heading"><div className="payment-provider-identity"><span className="payment-provider-icon slip">✓</span><div><h3>ยืนยันสลิป</h3><p>ผู้โดเนทโอนเข้าบัญชีของคุณโดยตรง</p></div></div><span className="payment-state pending"><i/>รอตั้งค่าบัญชี</span></div>
            <p className="payment-card-description">เพิ่มบัญชีปลายทางเพื่อใช้เป็นข้อมูลประกอบการตรวจสอบสลิป การตรวจสอบอัตโนมัติต้องเชื่อมต่อแหล่งข้อมูลธนาคารหรือผู้ให้บริการที่เชื่อถือได้ก่อน</p>
            <div className="payment-verification-list">
              <div className="payment-verification-row"><span className="payment-sub-icon">▦</span><div><b>พร้อมเพย์</b><small>{accounts.find(a=>a.provider==='promptpay')?.name || 'ยังไม่ได้เพิ่มบัญชี'} {accounts.find(a=>a.provider==='promptpay')?.masked ? '· '+accounts.find(a=>a.provider==='promptpay')?.masked : ''}</small></div><button type="button" className="payment-edit-action" onClick={()=>{setAccountType('promptpay');setModal(true)}}>＋ เพิ่มบัญชี</button><button type="button" className={enabled.promptpay?'switch on':'switch'} onClick={()=>toggle('promptpay')} aria-label="เปิดหรือปิดพร้อมเพย์"><i/></button></div>
              <div className="payment-verification-row"><span className="payment-sub-icon">▤</span><div><b>บัญชีธนาคาร</b><small>{accounts.find(a=>a.provider==='bank')?.name || 'ยังไม่ได้เพิ่มบัญชี'} {accounts.find(a=>a.provider==='bank')?.masked ? '· '+accounts.find(a=>a.provider==='bank')?.masked : ''}</small></div><button type="button" className="payment-edit-action" onClick={()=>{setAccountType('bank');setModal(true)}}>＋ เพิ่มบัญชี</button><button type="button" className={enabled.bank?'switch on':'switch'} onClick={()=>toggle('bank')} aria-label="เปิดหรือปิดบัญชีธนาคาร"><i/></button></div>
            </div>
            <div className="payment-note"><span>ⓘ</span> การเพิ่มบัญชีและเปิดสวิตช์เป็นเพียงการตั้งค่า ยังไม่ใช่การยืนยันสลิปหรือรับรองยอดโอนอัตโนมัติ</div>
          </section>
        </div>}
        {active==='accounts' && <><div className="admin-section-heading"><div><h2>บัญชีสำหรับตรวจสอบสลิป</h2><p>จัดการบัญชีธนาคารหรือ PromptPay ที่ใช้ตรวจสอบยอดชำระ</p></div><button className="solid-small" onClick={()=>setModal(true)}>＋ เพิ่มบัญชี</button></div><div className="channel-provider-card"><div className="provider-head"><div><b>บัญชีที่เชื่อมต่อ</b><small className="block-sub">CONNECTED VERIFICATION ACCOUNTS</small></div><span className="count-pill">{accounts.length} ACCOUNTS</span></div>{accounts.map((a)=><div className="account-row" key={a.id}><div className="account-icon">▣</div><div className="channel-info"><b>{a.name}</b><small>{a.type} · {a.masked}</small></div><span className={a.active?'status-connected':'status-offline'}><i/>{a.active?'เปิดใช้งาน':'ปิดใช้งาน'}</span><button className="text-action" onClick={()=>togglePaymentAccount(a.id,a.active)}>{a.active?'ปิด':'เปิด'}</button></div>)}{accounts.length===0&&<p className="empty-state">ยังไม่มีบัญชีที่เพิ่มไว้</p>}</div></>}
        {active==='overview' && <div className="overview-grid"><div className="metric-card"><small>DONATION TOTAL</small><b>฿0.00</b><span>ยอดโดเนทรวม</span></div><div className="metric-card"><small>DONATION COUNT</small><b>0</b><span>จำนวนรายการ</span></div><div className="metric-card"><small>PAYMENT CHANNELS</small><b>0 / 3</b><span>ช่องทางที่พร้อมรับเงินจริง</span></div><div className="channel-provider-card wide-card"><h2>เริ่มต้นใช้งาน MinhoDonate</h2><p>ตั้งค่าช่องทางรับเงิน เพิ่มบัญชีตรวจสอบ และปรับแต่งหน้าสาธารณะก่อนเปิดรับโดเนท</p><button className="solid-small" onClick={()=>setActive('channel')}>ตั้งค่าช่องทางโดเนท →</button></div></div>}
        {active==='page' && <div className="channel-provider-card settings-form"><h2>ปรับแต่งหน้าโดเนท</h2><p>ข้อมูลที่แสดงบนหน้า /gawinminho</p><label>ชื่อครีเอเตอร์<input defaultValue="GawinMinho"/></label><label>ข้อความต้อนรับ<textarea defaultValue="ขอบคุณที่สนับสนุนและเป็นกำลังใจให้กันนะครับ 🤍"/></label><label>ลิงก์หน้าโดเนท<div className="copy-field"><input readOnly value="https://minhodonate.vercel.app/gawinminho"/><button onClick={()=>navigator.clipboard?.writeText('https://minhodonate.vercel.app/gawinminho')}>คัดลอก</button></div></label></div>}
        {active==='history' && <div className="channel-provider-card"><h2>ประวัติการโดเนท</h2><div className="empty-state">ยังไม่มีรายการโดเนท</div></div>}
        {active==='alert' && <div className="widget-studio">
          <div className="admin-section-heading"><div><h2>วิดเจ็ตแจ้งเตือนการโดเนท</h2><p>Donate Alert Widget — ใส่ลิงก์ใน OBS เพื่อแสดงแจ้งเตือนบนสตรีม</p></div><span className="count-pill">ALERT WIDGET</span></div>
          <div className="widget-grid">
            <div className="widget-left">
              <div className="channel-provider-card widget-stage-card">
                <div className="widget-stage"><iframe key={previewSrc} src={previewSrc} title="Alert preview" className="widget-stage-frame"/></div>
                <div className="widget-actions"><button className="text-action" onClick={resetAlert}>↻ รีเซ็ตค่าเริ่มต้น</button><span className="widget-actions-right"><button className="outline-action" onClick={sendTestDonation} disabled={testSending || voicePreviewing}>{testSending ? 'กำลังทดสอบ… กรุณารอ' : '▶ Preview (เล่นเสียง)'}</button><button className="solid-small" onClick={()=>{try{window.localStorage.setItem('minhodonate-alert-voice',alertVoice);window.localStorage.setItem('minhodonate-alert-settings',JSON.stringify({alertTitle,alertDuration,alertTheme,alertTts,alertVoice,alertSound,alertStyle,alertPos,alertMin,alertGif,alertSoundUrl,alertSoundVolume,alertTtsVolume,alertRate,alertPitch,readName,readAmount,readMessage,maxMessageLength}))}catch{}setAlertSaved(true);setTimeout(()=>setAlertSaved(false),1800)}}>{alertSaved?'✓ บันทึกแล้ว':'บันทึก'}</button></span></div>
              </div>
              <div className="channel-provider-card widget-url-card">
                <b>Donate Alert Widget</b><small className="block-sub">คัดลอกลิงก์นี้ไปวางเป็น Browser Source ใน OBS (แนะนำ 1920 × 1080)</small>
                <div className="copy-field"><input readOnly value={widgetUrl}/><button onClick={()=>navigator.clipboard?.writeText(widgetUrl)}>คัดลอก</button></div>
                <small className="block-sub">ห้ามเผยแพร่ลิงก์นี้ให้ผู้อื่น</small>
              </div>
              <div className="channel-provider-card widget-test-card">
                <b>ทดสอบการแจ้งเตือน</b>
                
                <div className="widget-test-fields"><label>ชื่อผู้โดเนท<input value={alertName} onChange={e=>setAlertName(e.target.value)} maxLength={30}/></label><label>ยอดเงิน (บาท)<input type="number" min="1" max="999999" value={testAmount} onChange={e=>setTestAmount(e.target.value)}/></label></div><label>ข้อความโดเนท (TTS อ่านเฉพาะช่องนี้)<input value={testMessage} onChange={e=>setTestMessage(e.target.value)} maxLength={200}/></label><button className="solid-small" onClick={sendTestDonation} disabled={testSending || voicePreviewing}>{testSending ? 'กำลังทดสอบ… กรุณารอ' : '🔔 ส่งทดสอบขึ้นจอ'}</button>
                {uploadError && <p className="alert-hint" role="alert">{uploadError}</p>}<p className="alert-hint">ทดสอบบนหน้านี้ และส่งไปยัง OBS ที่เปิดลิงก์ในเบราว์เซอร์เดียวกัน โดยไม่สร้างรายการโดเนทจริง</p>
              </div>
            </div>
            <div className="channel-provider-card widget-settings">
              <div className="alert-card-heading"><div><h2>พื้นฐาน</h2><small>BASIC SETTINGS</small></div></div>
              <div className="widget-label">รูปแบบ</div>
              <div className="widget-style-grid">{alertStyles.map(st=><button key={st.id} className={'widget-style-card style-'+st.id+(alertStyle===st.id?' selected':'')} onClick={()=>setAlertStyle(st.id)}><span className="widget-style-thumb"><i/><i/></span><span>{st.label}</span></button>)}</div>
              <div className="widget-label">ตำแหน่งแนวตั้ง</div>
              <div className="widget-segment"><button className={alertPos==='center'?'on':''} onClick={()=>setAlertPos('center')}>กึ่งกลาง</button><button className={alertPos==='top'?'on':''} onClick={()=>setAlertPos('top')}>ด้านบน</button></div>
              <label>จำนวนเงินขั้นต่ำ (บาท)<input type="number" min="0" value={alertMin} onChange={e=>setAlertMin(e.target.value)}/><small className="block-sub">ยอดต่ำกว่านี้จะไม่แสดงแจ้งเตือน</small></label>
                            <div className="alert-setting-two">
                <label>ธีมสี<select value={alertTheme} onChange={e=>setAlertTheme(e.target.value)}><option value="lime">Minho Lime</option><option value="purple">Neon Purple</option><option value="blue">Cyber Blue</option><option value="pink">Candy Pink</option></select></label>
                <label>แสดงนาน<select value={alertDuration} onChange={e=>setAlertDuration(e.target.value)}><option value="4">4 วินาที</option><option value="6">6 วินาที</option><option value="8">8 วินาที</option><option value="10">10 วินาที</option><option value="15">15 วินาที</option></select></label>
              </div>
              <label>รูปภาพ / GIF จากเครื่อง<input type="file" accept="image/png,image/jpeg,image/gif,image/webp" onChange={e=>{const file=e.target.files?.[0];if(file)readLocalFile(file,'image',setAlertGif);e.currentTarget.value='';}}/><small className="block-sub">{alertGif?'เลือกไฟล์แล้ว ✓':'เลือก PNG, JPG, GIF หรือ WEBP (ไม่เกิน 512 KB)'}</small>{alertGif && <button type="button" className="outline-action" onClick={()=>setAlertGif('')}>นำรูปออก</button>}</label>
              <div className="alert-toggle-row"><div><b>เสียงแจ้งเตือน</b><small>เล่นเสียงเมื่อมีโดเนทเข้ามา</small></div><button className={alertSound?'switch on':'switch'} onClick={()=>setAlertSound(v=>!v)} aria-label="เปิดปิดเสียงแจ้งเตือน"><i/></button></div>
              {alertSound && <div className="tts-voice-picker">
                <label>ไฟล์เสียงแจ้งเตือนจากเครื่อง<input type="file" accept="audio/mpeg,audio/mp3,audio/wav,audio/x-wav,audio/ogg,audio/webm" onChange={e=>{const file=e.target.files?.[0];if(file)readLocalFile(file,'audio',setAlertSoundUrl);e.currentTarget.value='';}}/><small className="block-sub">{alertSoundUrl?'เลือกไฟล์เสียงแล้ว ✓':'เลือก MP3, WAV, OGG หรือ WEBM (ไม่เกิน 1 MB) — เว้นว่างใช้เสียงเหรียญ'}</small>{alertSoundUrl && <button type="button" className="outline-action" onClick={()=>setAlertSoundUrl('')}>นำเสียงออก</button>}</label>
                <label>ระดับเสียงแจ้งเตือน <b>{alertSoundVolume}%</b><input type="range" min="0" max="100" value={alertSoundVolume} onChange={e=>setAlertSoundVolume(e.target.value)}/></label>
              </div>}
              <div className="alert-toggle-row"><div><b>อ่านข้อความโดเนท (Text to Speech)</b><small>อ่านข้อความผ่านเสียงสังเคราะห์</small></div><button className={alertTts?'switch on':'switch'} onClick={()=>setAlertTts(v=>!v)} aria-label="เปิดปิดอ่านข้อความ"><i/></button></div>
              {alertTts && <div className="tts-voice-picker">
                <label>เสียงอ่านข้อความ<select value={alertVoice} onChange={e=>setAlertVoice(e.target.value)}>
                  <option value="siri">Google TTS — ภาษาไทย</option>
                  <option value="niwat">นิวัฒน์ — ผู้ชาย (Edge Neural)</option>
                  <option value="botnoi-smoke">Botnoi Smoke — ผู้ชาย (Premium)</option>
                  <option value="botnoi-neo">Botnoi Neo — ผู้ชาย (Premium)</option>
                </select></label>
                <button type="button" className="outline-action" onClick={previewVoice} disabled={voicePreviewing || testSending}>{voicePreviewing ? 'กำลังเล่น รอจนเสียงจบ…' : '🔊 ทดลองฟังเสียง'}</button>
                <div className="alert-toggle-row"><div><b>อ่านชื่อผู้โดเนท</b><small>พูดชื่อคนที่สนับสนุน</small></div><button className={readName?'switch on':'switch'} onClick={()=>setReadName(v=>!v)}><i/></button></div>
                <div className="alert-toggle-row"><div><b>อ่านยอดเงิน</b><small>พูดจำนวนเงินที่ได้รับ</small></div><button className={readAmount?'switch on':'switch'} onClick={()=>setReadAmount(v=>!v)}><i/></button></div>
                <div className="alert-toggle-row"><div><b>อ่านข้อความโดเนท</b><small>อ่านเฉพาะข้อความที่ผู้ชมพิมพ์</small></div><button className={readMessage?'switch on':'switch'} onClick={()=>setReadMessage(v=>!v)}><i/></button></div>
                <label>ความเร็วในการพูด (Rate) <b>{Number(alertRate).toFixed(2)}×</b><input type="range" min="0.7" max="1.3" step="0.05" value={alertRate} onChange={e=>setAlertRate(e.target.value)}/></label>
                <label>ระดับเสียงสูงต่ำ (Pitch) <b>{Number(alertPitch).toFixed(2)}×</b><input type="range" min="0.7" max="1.3" step="0.05" value={alertPitch} onChange={e=>setAlertPitch(e.target.value)}/></label>
                <label>ระดับเสียงพูด <b>{alertTtsVolume}%</b><input type="range" min="0" max="100" value={alertTtsVolume} onChange={e=>setAlertTtsVolume(e.target.value)}/></label>
                <label>จำนวนตัวอักษรสูงสุดของข้อความ<input type="number" min="1" max="500" value={maxMessageLength} onChange={e=>setMaxMessageLength(e.target.value)}/><small className="block-sub">จำกัดความยาวข้อความที่ระบบจะนำไปอ่าน</small></label>
                <small className="block-sub">เสียงสร้างจากเซิร์ฟเวอร์และเล่นหลังเสียงแจ้งเตือน</small>
              </div>}
            </div>
          </div>
          <div className="prototype-warning compact"><span>ⓘ</span><div><b>สถานะการเชื่อมต่อ</b><p>หน้าตา สไตล์ และการตั้งค่าวิดเจ็ตใช้งานได้แล้ว แต่การส่งแจ้งเตือนอัตโนมัติเมื่อมีผู้โดเนทจริงข้ามเครื่องยังต้องเชื่อมฐานข้อมูลและระบบ Realtime (เช่น Supabase) ก่อน</p></div></div>
        </div>}
      </div>
    </section>
    {modal&&<div className="modal-backdrop" onClick={()=>setModal(false)}><div className="info-modal admin-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setModal(false)}>×</button><span className="section-kicker">ADD VERIFICATION ACCOUNT</span><h3>เพิ่มบัญชีตรวจสอบสลิป</h3><label>ชื่อบัญชี<input value={accountName} onChange={e=>setAccountName(e.target.value)} placeholder="ชื่อเจ้าของบัญชี"/></label><label>ประเภทบัญชี<select value={accountType} onChange={e=>setAccountType(e.target.value)}><option value="promptpay">PromptPay</option><option value="truemoney">TrueMoney Wallet</option><option value="gift">TrueMoney Gift Envelope</option><option value="bank">บัญชีธนาคาร</option></select></label><label>เลขบัญชี / เบอร์พร้อมเพย์<input value={accountNumber} onChange={e=>setAccountNumber(e.target.value)} placeholder="กรอกข้อมูลบัญชี"/></label>{accountType==='promptpay' && <div className="promptpay-qr-scan"><b>หรืออัปโหลด QR PromptPay</b><small>ระบบอ่านเลขพร้อมเพย์จาก QR แล้วเติมให้โดยอัตโนมัติ</small><input type="file" accept="image/png,image/jpeg,image/webp" disabled={qrScanning} onChange={e=>{const file=e.target.files?.[0];void scanPromptPayQr(file);e.currentTarget.value='';}}/><span>{qrScanning?'กำลังอ่าน QR…':qrNotice}</span></div>}<p className="modal-caution">ข้อมูลจะถูกบันทึกในบัญชีของคุณเท่านั้น และเจ้าของช่องเท่านั้นที่จัดการได้</p>{accountNotice && <p className="alert-hint" role="alert">{accountNotice}</p>}<button className="modal-action" disabled={accountSaving} onClick={savePaymentAccount}>{accountSaving?'กำลังบันทึก…':'บันทึกบัญชีรับเงินจริง'}</button></div></div>}
  </main>
  );
}
