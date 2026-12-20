'use client';

import { useState } from 'react';

const navItems = [
  { id: 'overview', icon: '▦', label: 'ภาพรวม', mobileLabel: 'สรุป' },
  { id: 'channel', icon: '◉', label: 'ช่องทางโดเนท', mobileLabel: 'รับเงิน' },
  { id: 'page', icon: '▤', label: 'ปรับแต่งหน้าโดเนท', mobileLabel: 'หน้าโดเนท' },
  { id: 'accounts', icon: '▣', label: 'บัญชีตรวจสอบสลิป', mobileLabel: 'สลิป' },
  { id: 'history', icon: '↗', label: 'ประวัติการโดเนท', mobileLabel: 'ประวัติ' },
  { id: 'alert', icon: '♫', label: 'Donation Alert / OBS', mobileLabel: 'แจ้งเตือน' },
];
export default function Dashboard() {
  const [active, setActive] = useState('channel');
  const [tmConnected, setTmConnected] = useState(false);
  const [enabled, setEnabled] = useState({ truemoney: true, promptpay: true, gift: true });
  const [accounts, setAccounts] = useState([{name:'บัญชีตัวอย่างสำหรับแสดงผล', type:'PromptPay', masked:'xxx-x-xxxxx-x', active:true}]);
  const [modal, setModal] = useState(false);
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountType, setAccountType] = useState('PromptPay');
  const [alertName, setAlertName] = useState('GawinMinho');
  const [alertTitle, setAlertTitle] = useState('ขอบคุณที่โดเนท!');
  const [alertDuration, setAlertDuration] = useState('8');
  const [alertTheme, setAlertTheme] = useState('lime');
  const [alertTts, setAlertTts] = useState(true);
  const [alertSound, setAlertSound] = useState(true);
  const [testAlert, setTestAlert] = useState(false);
  const [testAmount, setTestAmount] = useState('100');

  function toggle(id) {
    setEnabled(function (previous) {
      return {
        truemoney: id === 'truemoney' ? !previous.truemoney : previous.truemoney,
        promptpay: id === 'promptpay' ? !previous.promptpay : previous.promptpay,
        gift: id === 'gift' ? !previous.gift : previous.gift
      };
    });
  }

  const activeItem = navItems.find(function (item) {
    return item.id === active;
  });
  const title = activeItem ? activeItem.label : 'ภาพรวม';
  return (
    <main className="admin-app">
    <aside className="admin-sidebar"><a href="/" className="admin-logo"><span className="brand-symbol">M</span><span>MINHODONATE<small>CREATOR CENTER</small></span></a>
      <div className="admin-profile"><div className="admin-avatar">GM</div><div><b>GawinMinho</b><small>Creator account</small></div><span className="profile-dots">•••</span></div>
      <div className="sidebar-label">WORKSPACE</div><nav className="admin-nav">{navItems.map(n=><button key={n.id} onClick={()=>setActive(n.id)} className={active===n.id?'current':''}><span className="nav-icon">{n.icon}</span><span className="nav-label">{n.label}</span><span className="nav-mobile-label">{n.mobileLabel}</span>{active===n.id&&<i/>}</button>)}</nav>
      <div className="sidebar-bottom"><a href="/gawinminho" target="_blank">↗ ดูหน้าโดเนทสาธารณะ</a><div className="sidebar-version">MINHODONATE <span>v0.2 PREVIEW</span></div></div>
    </aside>
    <section className="admin-main"><header className="admin-topbar"><div><span className="breadcrumb">DASHBOARD /</span> {title}</div><div className="admin-top-right"><span className="admin-status"><i/> ระบบตัวอย่าง</span><div className="mini-avatar">GM</div></div></header>
      <div className="admin-content"><div className="page-title-row"><div><span className="section-kicker">CREATOR DASHBOARD</span><h1>{title}</h1><p>จัดการระบบโดเนทและการรับเงินของช่อง GawinMinho</p></div><a className="preview-link" href="/gawinminho" target="_blank">เปิดหน้าโดเนท ↗</a></div>
        <div className="prototype-warning"><span>ⓘ</span><div><b>โหมดตัวอย่าง — ยังไม่มีการบันทึกข้อมูลจริง</b><p>การตั้งค่าที่เปลี่ยนในหน้านี้จะอยู่ชั่วคราวในเบราว์เซอร์เท่านั้น ยังไม่เชื่อมต่อระบบล็อกอิน ฐานข้อมูล หรือผู้ให้บริการชำระเงินจริง</p></div></div>
        {active==='channel' && <><div className="admin-section-heading"><div><h2>จัดการช่องทางการโดเนท</h2><p>เชื่อมต่อและเปิด / ปิดช่องทางที่ต้องการให้ผู้ชมใช้สนับสนุน</p></div><span className="count-pill">3 CHANNELS</span></div>
          <div className="channel-provider-card"><div className="provider-head"><div className="provider-brand"><span className="provider-logo tm-logo">T</span><div><b>TrueMoney</b><small>TRUE MONEY WALLET CONNECTION</small></div></div><span className={tmConnected?'status-connected':'status-offline'}><i/>{tmConnected?'เชื่อมต่อแล้ว':'ยังไม่ได้เชื่อมต่อ'}</span></div><p className="provider-desc">เชื่อมต่อบัญชี TrueMoney เพื่อรับยอดโดเนทและซองของขวัญจากผู้ชม</p><button className="outline-action" onClick={()=>setTmConnected(!tmConnected)}>{tmConnected?'ยกเลิกการเชื่อมต่อ (ตัวอย่าง)':'เชื่อมต่อ TrueMoney +'}</button><div className="provider-subchannels"><div className="subchannel-heading">ช่องทางย่อยของ TrueMoney</div>{[{id:'truemoney',name:'TrueMoney Wallet',desc:'รับเงินผ่านวอลเล็ท'},{id:'gift',name:'TrueMoney Gift Envelope',desc:'รับเงินผ่านซองของขวัญ'}].map(c=><div className="channel-row" key={c.id}><div className="channel-symbol">{c.id==='gift'?'▧':'฿'}</div><div className="channel-info"><b>{c.name}</b><small>{c.desc}</small></div><button className={enabled[c.id as keyof typeof enabled]?'switch on':'switch'} onClick={()=>toggle(c.id)} aria-label={'toggle '+c.name}><i/></button></div>)}</div></div>
          <div className="channel-provider-card"><div className="provider-head"><div className="provider-brand"><span className="provider-logo pp-logo">▦</span><div><b>PromptPay</b><small>THAI QR PAYMENT</small></div></div><span className="status-offline"><i/>ยังไม่ตั้งค่าบัญชี</span></div><p className="provider-desc">ให้ผู้ชมสแกน QR เพื่อชำระผ่านแอปธนาคารหรือแอปที่รองรับ</p><div className="channel-row standalone"><div className="channel-symbol">▦</div><div className="channel-info"><b>PromptPay QR</b><small>รับชำระผ่านพร้อมเพย์</small></div><button className={enabled.promptpay?'switch on':'switch'} onClick={()=>toggle('promptpay')} aria-label="toggle PromptPay"><i/></button></div></div>
        </>}
        {active==='accounts' && <><div className="admin-section-heading"><div><h2>บัญชีสำหรับตรวจสอบสลิป</h2><p>จัดการบัญชีธนาคารหรือ PromptPay ที่ใช้ตรวจสอบยอดชำระ</p></div><button className="solid-small" onClick={()=>setModal(true)}>＋ เพิ่มบัญชี</button></div><div className="channel-provider-card"><div className="provider-head"><div><b>บัญชีที่เชื่อมต่อ</b><small className="block-sub">CONNECTED VERIFICATION ACCOUNTS</small></div><span className="count-pill">{accounts.length} ACCOUNTS</span></div>{accounts.map((a,i)=><div className="account-row" key={i}><div className="account-icon">▣</div><div className="channel-info"><b>{a.name}</b><small>{a.type} · {a.masked}</small></div><span className={a.active?'status-connected':'status-offline'}><i/>{a.active?'เปิดใช้งาน':'ปิดใช้งาน'}</span><button className="text-action" onClick={()=>setAccounts(prev=>prev.map((x,j)=>j===i?{...x,active:!x.active}:x))}>{a.active?'ปิด':'เปิด'}</button></div>)}{accounts.length===0&&<p className="empty-state">ยังไม่มีบัญชีที่เพิ่มไว้</p>}</div></>}
        {active==='overview' && <div className="overview-grid"><div className="metric-card"><small>DONATION TOTAL</small><b>฿0.00</b><span>ยอดโดเนทรวม</span></div><div className="metric-card"><small>DONATION COUNT</small><b>0</b><span>จำนวนรายการ</span></div><div className="metric-card"><small>PAYMENT CHANNELS</small><b>0 / 3</b><span>ช่องทางที่พร้อมรับเงินจริง</span></div><div className="channel-provider-card wide-card"><h2>เริ่มต้นใช้งาน MinhoDonate</h2><p>ตั้งค่าช่องทางรับเงิน เพิ่มบัญชีตรวจสอบ และปรับแต่งหน้าสาธารณะก่อนเปิดรับโดเนท</p><button className="solid-small" onClick={()=>setActive('channel')}>ตั้งค่าช่องทางโดเนท →</button></div></div>}
        {active==='page' && <div className="channel-provider-card settings-form"><h2>ปรับแต่งหน้าโดเนท</h2><p>ข้อมูลที่แสดงบนหน้า /gawinminho</p><label>ชื่อครีเอเตอร์<input defaultValue="GawinMinho"/></label><label>ข้อความต้อนรับ<textarea defaultValue="ขอบคุณที่สนับสนุนและเป็นกำลังใจให้กันนะครับ 🤍"/></label><label>ลิงก์หน้าโดเนท<div className="copy-field"><input readOnly value="https://minhodonate.vercel.app/gawinminho"/><button onClick={()=>navigator.clipboard?.writeText('https://minhodonate.vercel.app/gawinminho')}>คัดลอก</button></div></label></div>}
        {active==='history' && <div className="channel-provider-card"><h2>ประวัติการโดเนท</h2><div className="empty-state">ยังไม่มีรายการโดเนท</div></div>}
        {active==='alert' && <div className="alert-studio">
          <div className="admin-section-heading"><div><h2>Donation Alert</h2><p>ออกแบบหน้าต่างแจ้งเตือนโดเนทสำหรับ OBS และทดสอบก่อนใช้งานจริง</p></div><span className="count-pill">ALERT STUDIO</span></div>
          <div className="alert-studio-grid">
            <div className="channel-provider-card alert-settings">
              <div className="alert-card-heading"><div><h2>ตั้งค่าการแจ้งเตือน</h2><small>ALERT CUSTOMIZATION</small></div><span className="status-connected"><i/>แก้ไขได้</span></div>
              <label>ชื่อที่แสดงบน Alert<input value={alertName} onChange={e=>setAlertName(e.target.value)} maxLength={30}/></label>
              <label>ข้อความหัวข้อ<input value={alertTitle} onChange={e=>setAlertTitle(e.target.value)} maxLength={50}/></label>
              <div className="alert-setting-two">
                <label>ธีมสี<select value={alertTheme} onChange={e=>setAlertTheme(e.target.value)}><option value="lime">Minho Lime</option><option value="purple">Neon Purple</option><option value="blue">Cyber Blue</option><option value="pink">Candy Pink</option></select></label>
                <label>แสดงนาน (วินาที)<select value={alertDuration} onChange={e=>setAlertDuration(e.target.value)}><option value="4">4 วินาที</option><option value="6">6 วินาที</option><option value="8">8 วินาที</option><option value="10">10 วินาที</option><option value="15">15 วินาที</option></select></label>
              </div>
              <div className="alert-toggle-row"><div><b>อ่านข้อความโดเนท (TTS)</b><small>อ่านข้อความจากผู้สนับสนุนออกเสียง</small></div><button className={alertTts?'switch on':'switch'} onClick={()=>setAlertTts(v=>!v)} aria-label="เปิดปิดอ่านข้อความ"><i/></button></div>
              <div className="alert-toggle-row"><div><b>เสียงแจ้งเตือน</b><small>เล่นเสียงเมื่อมีโดเนทเข้ามา</small></div><button className={alertSound?'switch on':'switch'} onClick={()=>setAlertSound(v=>!v)} aria-label="เปิดปิดเสียงแจ้งเตือน"><i/></button></div>
              <div className="test-amount-row"><label>ยอดสำหรับทดสอบ (บาท)<input type="number" min="1" max="999999" value={testAmount} onChange={e=>setTestAmount(e.target.value)}/></label><button className="solid-small" onClick={() => {
                  setTestAlert(true);
                  if (typeof BroadcastChannel !== 'undefined') {
                    const channel = new BroadcastChannel('minhodonate-alert');
                    channel.postMessage({ donation: {
                      name: alertName.trim() || 'ผู้สนับสนุน',
                      amount: Math.max(1, Number(testAmount) || 100),
                      message: 'ขอบคุณที่สนับสนุน GawinMinho! 🤍',
                    }});
                    channel.close();
                  }
                }}>▶ ทดสอบ Alert ใน OBS</button></div>
              <p className="alert-hint">ปุ่มทดสอบจะแสดงตัวอย่างบนหน้าจอนี้ทันที โดยไม่สร้างรายการโดเนทหรือเรียกเก็บเงินจริง</p>
            </div>
            <div className="channel-provider-card alert-preview-card">
              <div className="alert-card-heading"><div><h2>ตัวอย่างบนหน้าจอ</h2><small>LIVE PREVIEW</small></div><span className="preview-live-dot">PREVIEW</span></div>
              <div className={'alert-preview-stage theme-'+alertTheme}>
                {testAlert ? <div className="alert-preview-popup"><div className="alert-preview-icon">♥</div><div className="alert-preview-copy"><strong>{alertTitle || 'ขอบคุณที่โดเนท!'}</strong><b>{alertName || 'ผู้สนับสนุน'} <em>สนับสนุน ฿{Math.max(1,Number(testAmount)||1).toLocaleString('th-TH')}</em></b><p>ขอให้สตรีมสนุกนะครับ เป็นกำลังใจให้เสมอ 🤍</p></div></div> : <div className="preview-placeholder"><span>♫</span><b>Donation Alert Preview</b><small>กด “ทดสอบ Alert” เพื่อดูตัวอย่าง</small></div>}
              </div>
              <div className="alert-preview-foot"><span>พื้นหลังโปร่งใส · เหมาะสำหรับ OBS</span><button className="text-action" onClick={()=>setTestAlert(false)}>รีเซ็ตตัวอย่าง</button></div>
              <div className="obs-source-box"><b>OBS Browser Source URL</b><div><code>{`https://minhodonate.vercel.app/overlay/gawinminho?title=${encodeURIComponent(alertTitle)}&duration=${alertDuration}&theme=${alertTheme}&tts=${alertTts?'1':'0'}&sound=${alertSound?'1':'0'}`}</code><button onClick={()=>navigator.clipboard?.writeText(`https://minhodonate.vercel.app/overlay/gawinminho?title=${encodeURIComponent(alertTitle)}&duration=${alertDuration}&theme=${alertTheme}&tts=${alertTts?'1':'0'}&sound=${alertSound?'1':'0'}`}}>คัดลอก</button></div><small>เพิ่มเป็น Browser Source ใน OBS · แนะนำ 800 × 250 px</small></div>
            </div>
          </div>
          <div className="prototype-warning compact"><span>ⓘ</span><div><b>สถานะการเชื่อมต่อ</b><p>ตอนนี้ทดสอบหน้าตาและการตั้งค่าบนแดชบอร์ดได้แล้ว แต่การส่ง Alert อัตโนมัติเมื่อมีผู้โดเนทจริง, TTS จากข้อความจริง และการซิงก์ข้าม OBS ยังต้องเชื่อมฐานข้อมูลและระบบ Realtime ก่อน</p></div></div>
        </div>}
      </div>
    </section>
    {modal&&<div className="modal-backdrop" onClick={()=>setModal(false)}><div className="info-modal admin-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setModal(false)}>×</button><span className="section-kicker">ADD VERIFICATION ACCOUNT</span><h3>เพิ่มบัญชีตรวจสอบสลิป</h3><label>ชื่อบัญชี<input value={accountName} onChange={e=>setAccountName(e.target.value)} placeholder="ชื่อเจ้าของบัญชี"/></label><label>ประเภทบัญชี<select value={accountType} onChange={e=>setAccountType(e.target.value)}><option>PromptPay</option><option>ธนาคาร</option></select></label><label>เลขบัญชี / เบอร์พร้อมเพย์<input value={accountNumber} onChange={e=>setAccountNumber(e.target.value)} placeholder="กรอกข้อมูลบัญชี"/></label><p className="modal-caution">ตัวอย่างหน้าจอเท่านั้น อย่ากรอกข้อมูลบัญชีจริงจนกว่าจะเปิดระบบล็อกอินและจัดเก็บข้อมูลอย่างปลอดภัย</p><button className="modal-action" onClick={()=>{if(accountName&&accountNumber){setAccounts(p=>[...p,{name:accountName,type:accountType,masked:'••••••••',active:true}]);setAccountName('');setAccountNumber('');setModal(false)}}}>เพิ่มบัญชีตัวอย่าง</button></div></div>}
  </main>
  );
}
