'use client';

import { useState } from 'react';

const presets = [20, 50, 100, 200, 500];
const channels = [
  { id: 'truemoney', title: 'TrueMoney Wallet', desc: 'ชำระผ่านบัญชี TrueMoney', icon: '฿' },
  { id: 'promptpay', title: 'PromptPay', desc: 'สแกน QR ผ่านแอปธนาคาร', icon: '▦' },
  { id: 'gift', title: 'TrueMoney Gift Envelope', desc: 'ส่งซองของขวัญ TrueMoney', icon: '▧' },
];

export default function DonatePage() {
  const [amount, setAmount] = useState(50);
  const [custom, setCustom] = useState('');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [method, setMethod] = useState('promptpay');
  const [alert, setAlert] = useState(true);
  const [anonymous, setAnonymous] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [paymentQr, setPaymentQr] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const [paymentLoading, setPaymentLoading] = useState(false);
  const startPayment = async () => {
    setShowInfo(true);
    setPaymentQr('');
    setPaymentError('');
    if (method !== 'promptpay') {
      setPaymentError('ช่องทางนี้ยังไม่เชื่อมต่อผู้ให้บริการเงินจริง กรุณาเลือก PromptPay หรือรอการตั้งค่าจากเจ้าของช่อง');
      return;
    }
    setPaymentLoading(true);
    try {
      const response = await fetch('/api/payments/promptpay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: selectedAmount }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'ไม่สามารถสร้าง QR ได้');
      setPaymentQr(data.qrDataUrl);
    } catch (error) {
      setPaymentError(error instanceof Error ? error.message : 'เกิดข้อผิดพลาด กรุณาลองใหม่');
    } finally {
      setPaymentLoading(false);
    }
  };
  const selectedAmount = custom ? Math.max(1, Number(custom) || 1) : amount;
  return (
    <main className="public-page">
      <header className="public-topbar">
        <a href="/" className="public-brand"><span className="brand-symbol">M</span><span>MINHODONATE</span></a>
        <span className="secure-label"><i/> OFFICIAL DONATION PAGE</span>
      </header>
      <div className="donate-layout">
        <section className="creator-panel">
          <div className="creator-cover-art"><span className="cover-tag">GAMING · CREATOR</span><span className="cover-orbit">GM</span></div>
          <div className="creator-identity">
            <div className="creator-avatar">GM</div>
            <div className="creator-name-wrap"><div className="online"><i/> ONLINE</div><h1>GawinMinho</h1><p>ขอบคุณที่สนับสนุนและเป็นกำลังใจให้กันนะครับ 🤍</p></div>
          </div>
          <div className="creator-stats"><div><b>SUPPORT THE CREATOR</b><span>ทุกยอดโดเนทช่วยให้ผมสร้างคอนเทนต์ต่อไปได้</span></div><span className="heart-mark">♡</span></div>
          <div className="creator-socials"><span>GawinMinho</span><span>THANK YOU FOR YOUR SUPPORT</span></div>
        </section>
        <section className="donation-form-card">
          <div className="form-heading"><div><span className="section-kicker">SEND A DONATION</span><h2>ส่งกำลังใจให้ครีเอเตอร์</h2></div><span className="thb-pill">THB ฿</span></div>
          <div className="donation-fields">
            <div className="field-block"><div className="field-label"><label>จำนวนเงินที่ต้องการโดเนท</label><span>เลือกจำนวนหรือกรอกเอง</span></div>
              <div className="preset-grid">{presets.map(v => <button type="button" key={v} onClick={() => {setAmount(v);setCustom('')}} className={!custom && amount===v?'preset active':'preset'}><small>฿</small>{v}</button>)}</div>
              <div className="custom-amount"><span>฿</span><input aria-label="จำนวนเงินอื่น" type="number" min="1" value={custom} onChange={e=>setCustom(e.target.value)} placeholder="ระบุจำนวนเงินอื่น ๆ"/></div>
            </div>
            <div className="field-block"><label htmlFor="donor-name">ชื่อผู้โดเนท</label><input id="donor-name" value={name} onChange={e=>setName(e.target.value)} placeholder="ชื่อที่ต้องการให้แสดงบนหน้าจอ" maxLength={40}/><label className="check-line"><input type="checkbox" checked={anonymous} onChange={e=>setAnonymous(e.target.checked)}/> ไม่แสดงชื่อ (Anonymous)</label></div>
            <div className="field-block"><div className="field-label"><label htmlFor="donor-message">ข้อความถึงครีเอเตอร์</label><span>{message.length}/200</span></div><textarea id="donor-message" value={message} onChange={e=>setMessage(e.target.value)} maxLength={200} placeholder="พิมพ์ข้อความให้กำลังใจ..."/></div>
            <div className="field-block"><div className="field-label"><label>เลือกรูปแบบการแจ้งเตือน</label><span>DONATION ALERT</span></div><label className="alert-option"><input type="checkbox" checked={alert} onChange={e=>setAlert(e.target.checked)}/><span className="alert-icon">♫</span><span><b>แสดงข้อความบนหน้าจอสตรีม</b><small>เปิดการแจ้งเตือนโดเนท (ถ้าระบบ Alert เชื่อมต่อแล้ว)</small></span></label></div>
            <div className="field-block"><div className="field-label"><label>ช่องทางการชำระเงิน</label><span>เลือก 1 ช่องทาง</span></div><div className="payment-options">{channels.map(c=><button type="button" key={c.id} onClick={()=>setMethod(c.id)} className={method===c.id?'payment-option selected':'payment-option'}><span className="payment-icon">{c.icon}</span><span className="payment-copy"><b>{c.title}</b><small>{c.desc}</small></span><i className="radio-dot"/></button>)}</div></div>
            <button type="button" className="donate-submit" onClick={startPayment} disabled={paymentLoading}>ดำเนินการชำระเงิน <b>฿{selectedAmount.toLocaleString('th-TH')}</b><span>→</span></button>
            <p className="payment-footnote"><span>⌑</span> การชำระเงินจะเปิดใช้งานเมื่อเจ้าของช่องเชื่อมต่อระบบรับเงินจริงแล้ว</p>
          </div>
        </section>
      </div>
      <footer className="public-footer"><a href="/" className="public-brand"><span className="brand-symbol">M</span><span>MINHODONATE</span></a><span>POWERED BY MINHODONATE · 2026</span><button onClick={()=>setShowInfo(true)}>เงื่อนไขการโดเนท</button></footer>
      {showInfo && <div className="modal-backdrop" onClick={()=>setShowInfo(false)}><div className="info-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setShowInfo(false)}>×</button><span className="section-kicker">{paymentQr ? 'PROMPTPAY PAYMENT' : 'PAYMENT STATUS'}</span><h3>{paymentQr ? 'สแกน QR เพื่อชำระเงิน' : paymentLoading ? 'กำลังสร้างรายการชำระเงิน…' : 'ยังไม่สามารถชำระเงินได้'}</h3>{paymentQr ? <><img className="payment-qr-image" src={paymentQr} alt="PromptPay QR สำหรับชำระเงิน"/><p className="payment-qr-amount">ยอดชำระ ฿{selectedAmount.toLocaleString('th-TH')}</p><p>หลังชำระเงินแล้ว ระบบยังต้องตรวจสอบธุรกรรมจากผู้ให้บริการก่อนยืนยันยอดโดเนท</p></> : <p>{paymentError || 'กำลังเตรียมระบบชำระเงิน กรุณารอสักครู่'}</p>}<button className="modal-action" onClick={()=>setShowInfo(false)}>ปิดหน้าต่าง</button></div></div>}
    </main>
  );
}
