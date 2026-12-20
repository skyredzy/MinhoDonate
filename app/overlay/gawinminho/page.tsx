'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type Donation = { name?: string; amount?: number; message?: string };
type AlertSettings = { title: string; duration: number; theme: string; tts: boolean; sound: boolean; gif: string };

const samples: Donation[] = [
  { name: 'NongSom_TH', amount: 100, message: 'สู้ๆ นะครับพี่ ไลฟ์สนุกมาก!' },
  { name: 'คุณชายสายเปย์', amount: 500, message: 'เอาไปซื้อน้ำกินครับ อย่าลืมพักผ่อนด้วย' },
  { name: 'Guest99', amount: 20, message: '' },
];

export default function DonationOverlay() {
  const [settings, setSettings] = useState<AlertSettings>({
    title: 'ขอบคุณที่โดเนท!', duration: 6, theme: 'lime', tts: true, sound: true, gif: '',
  });
  const [current, setCurrent] = useState<Donation | null>(null);
  const [visible, setVisible] = useState(false);
  const [testMode, setTestMode] = useState(false);
  const [isObs, setIsObs] = useState(false);
  const queue = useRef<Donation[]>([]);
  const playing = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audio = useRef<AudioContext | null>(null);

  const playChime = useCallback(async () => {
    try {
      const Ctx = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      if (!audio.current) audio.current = new Ctx();
      if (audio.current.state === 'suspended') await audio.current.resume();
      const ctx = audio.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.16, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + 0.6);
    } catch { /* Audio can be blocked until OBS/browser permits playback. */ }
  }, []);

  const speak = useCallback((donation: Donation) => {
    if (!settings.tts || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(
      `${donation.name || 'ผู้ไม่ประสงค์ออกนาม'} โดเนทมา ${donation.amount || 0} บาท ${donation.message || ''}`
    );
    speech.lang = 'th-TH';
    speech.rate = 1.05;
    window.speechSynthesis.speak(speech);
  }, [settings.tts]);

  const runNext = useCallback(() => {
    if (playing.current || queue.current.length === 0) return;
    playing.current = true;
    const donation = queue.current.shift()!;
    setCurrent(donation);
    setVisible(true);
    if (settings.sound) void playChime();
    const speechTimer = setTimeout(() => speak(donation), 800);
    timer.current = setTimeout(() => {
      clearTimeout(speechTimer);
      setVisible(false);
      window.speechSynthesis?.cancel();
      timer.current = setTimeout(() => {
        playing.current = false;
        setCurrent(null);
        runNext();
      }, 550);
    }, settings.duration * 1000);
  }, [playChime, settings.duration, settings.sound, speak]);

  const enqueue = useCallback((data: Donation) => {
    const amount = Number(data.amount);
    if (!Number.isFinite(amount) || amount <= 0) return;
    queue.current.push({
      name: String(data.name || 'ผู้ไม่ประสงค์ออกนาม').slice(0, 40),
      amount,
      message: String(data.message || '').slice(0, 200),
    });
    runNext();
  }, [runNext]);

  useEffect(() => {
    setIsObs(Boolean((window as typeof window & { obsstudio?: unknown }).obsstudio));
    const params = new URLSearchParams(window.location.search);
    setSettings({
      title: params.get('title') || 'ขอบคุณที่โดเนท!',
      duration: Math.min(30, Math.max(3, Number(params.get('duration')) || 6)),
      theme: ['lime', 'purple', 'blue', 'pink'].includes(params.get('theme') || '') ? params.get('theme')! : 'lime',
      tts: params.get('tts') !== '0',
      sound: params.get('sound') !== '0',
      gif: params.get('gif') || '',
    });
    setTestMode(params.get('test') === '1');

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'minhodonate:donation') enqueue(event.data.donation || {});
    };
    window.addEventListener('message', onMessage);
    let channel: BroadcastChannel | null = null;
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel('minhodonate-alert');
      channel.onmessage = event => {
        if (event.data?.type === 'donation') enqueue(event.data.donation || {});
      };
    }
    return () => {
      window.removeEventListener('message', onMessage);
      channel?.close();
      if (timer.current) clearTimeout(timer.current);
      window.speechSynthesis?.cancel();
      void audio.current?.close();
    };
  }, [enqueue]);

  const testDonate = () => enqueue(samples[Math.floor(Math.random() * samples.length)]);

  return <main className="md-alert-root">
    <div className={`md-alert-wrap ${visible ? 'is-visible' : ''} theme-${settings.theme}`}>
      {settings.gif && <img className="md-alert-gif" src={settings.gif} alt="" />}
      <section className="md-alert-card">
        <div className="md-alert-title">{settings.title}</div>
        <div className="md-alert-head">
          <span className="md-alert-name">{current?.name}</span>
          <span>โดเนทมา</span>
          <strong className="md-alert-amount">฿{Number(current?.amount || 0).toLocaleString('th-TH')}</strong>
        </div>
        {!!current?.message && <p className="md-alert-message">{current.message}</p>}
        <div key={current ? `${current.name}-${current.amount}-${visible}` : 'empty'} className="md-alert-progress" style={{ animationDuration: `${settings.duration}s` }} />
      </section>
    </div>
    {!isObs && <button className="md-alert-test" onClick={testDonate}>🔔 ทดสอบ Alert</button>}
    {testMode && <span className="md-alert-test-hint">MINHODONATE · TEST MODE</span>}
    <style jsx global>{`
      html,body{margin:0!important;width:100%;height:100%;overflow:hidden!important;background:transparent!important}
      .md-alert-root{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:22px;pointer-events:none;font-family:'IBM Plex Sans Thai',sans-serif}
      .md-alert-wrap{display:flex;flex-direction:column;align-items:center;width:min(100%,600px);opacity:0;transform:translateY(28px) scale(.86);transition:opacity .45s,transform .5s cubic-bezier(.34,1.56,.64,1)}
      .md-alert-wrap.is-visible{opacity:1;transform:translateY(0) scale(1)}
      .md-alert-card{position:relative;overflow:hidden;width:100%;padding:23px 27px 19px;border:1.5px solid #b9e96d;border-radius:19px;background:linear-gradient(135deg,rgba(24,31,23,.96),rgba(39,49,32,.96));box-shadow:0 15px 38px #0006,0 0 22px #b9eb6840;color:#fff;text-align:center}
      .md-alert-title{font-size:14px;font-weight:700;color:#d6f5a4;margin-bottom:7px}
      .md-alert-head{display:flex;justify-content:center;align-items:baseline;flex-wrap:wrap;gap:7px;font-size:23px;font-weight:700;line-height:1.45;text-shadow:0 2px 4px #0008}
      .md-alert-name{color:#b9eb68;font-weight:800;overflow-wrap:anywhere}
      .md-alert-amount{font-size:28px;color:#ffe16a;font-weight:900}
      .md-alert-message{margin:12px 0 0;padding:10px 14px;border-radius:10px;background:#ffffff12;color:#edf2e9;font-size:17px;line-height:1.5;overflow-wrap:anywhere}
      .md-alert-progress{position:absolute;bottom:0;left:18px;right:18px;height:4px;border-radius:5px;background:linear-gradient(90deg,#b9eb68,#38bdf8,#a855f7);transform-origin:left;animation:mdAlertBar linear forwards}
      @keyframes mdAlertBar{from{transform:scaleX(1)}to{transform:scaleX(0)}}
      .theme-purple .md-alert-card{border-color:#bba2ff;box-shadow:0 15px 38px #0006,0 0 22px #a855f740}.theme-purple .md-alert-name{color:#c7b4ff}
      .theme-blue .md-alert-card{border-color:#83c9ff;box-shadow:0 15px 38px #0006,0 0 22px #38bdf840}.theme-blue .md-alert-name{color:#83c9ff}
      .theme-pink .md-alert-card{border-color:#ffacd1;box-shadow:0 15px 38px #0006,0 0 22px #ec489940}.theme-pink .md-alert-name{color:#ffacd1}
      .md-alert-gif{width:145px;height:145px;object-fit:contain;margin-bottom:-22px;z-index:2;filter:drop-shadow(0 8px 16px #0006)}
      .md-alert-test{position:fixed;right:18px;bottom:18px;pointer-events:auto;border:0;border-radius:10px;padding:11px 16px;background:#b9eb68;color:#26351b;font-weight:800;box-shadow:0 5px 18px #0003;cursor:pointer}
      .md-alert-test-hint{position:fixed;left:12px;bottom:10px;color:#fff9;font:700 9px Arial;letter-spacing:1.2px}
      @media(max-width:520px){.md-alert-card{padding:19px 14px 16px}.md-alert-head{font-size:18px}.md-alert-amount{font-size:23px}.md-alert-message{font-size:14px}.md-alert-gif{width:110px;height:110px}}
    `}</style>
  </main>;
}
