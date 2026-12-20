'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type Donation = { name?: string; amount?: number; message?: string; gif?: string };
type AlertSettings = { title: string; duration: number; theme: string; tts: boolean; sound: boolean; gif: string; soundUrl: string };

const samples: Donation[] = [
  { name: 'โทนี่', amount: 500, message: 'ติดตามมานานแล้วครับ FC มาก ๆ ครับ สู้ๆ นะครับผม' },
  { name: 'NongSom_TH', amount: 100, message: 'สู้ๆ นะครับพี่ ไลฟ์สนุกมาก!' },
  { name: 'คุณชายสายเปย์', amount: 1000, message: 'เอาไปซื้อน้ำกินครับ อย่าลืมพักผ่อนด้วย' },
];

const wait = (ms: number) => new Promise<void>(resolve => window.setTimeout(resolve, ms));

export default function DonationOverlay() {
  const [settings, setSettings] = useState<AlertSettings>({
    title: 'ขอบคุณที่โดเนท!', duration: 6, theme: 'lime', tts: true, sound: true, gif: '', soundUrl: '',
  });
  const [current, setCurrent] = useState<Donation | null>(null);
  const [visible, setVisible] = useState(false);
  const [isObs, setIsObs] = useState(false);
  const queue = useRef<Donation[]>([]);
  const playing = useRef(false);
  const audio = useRef<AudioContext | null>(null);
  const effectAudio = useRef<HTMLAudioElement | null>(null);

  const playCoinChime = useCallback(async () => {
    try {
      const Ctx = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      if (!audio.current) audio.current = new Ctx();
      if (audio.current.state === 'suspended') await audio.current.resume();
      const ctx = audio.current;
      const now = ctx.currentTime;
      [[1046.5, 0, 0.4], [1318.51, 0.12, 0.4]].forEach(([frequency, offset, length]) => {
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(frequency, now + offset);
        gain.gain.setValueAtTime(0.3, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + length);
        oscillator.connect(gain);
        gain.connect(ctx.destination);
        oscillator.start(now + offset);
        oscillator.stop(now + offset + length);
      });
      await wait(600);
    } catch { /* Audio may be blocked by browser autoplay policy. */ }
  }, []);

  const playEffect = useCallback(async () => {
    if (!settings.sound) return;
    if (settings.soundUrl) {
      try {
        const player = effectAudio.current || new Audio();
        effectAudio.current = player;
        player.src = settings.soundUrl;
        player.currentTime = 0;
        player.volume = 0.8;
        await new Promise<void>(resolve => {
          player.onended = () => resolve();
          player.onerror = () => resolve();
          const result = player.play();
          if (result) result.catch(() => resolve());
        });
        return;
      } catch { /* Use generated coin sound as fallback. */ }
    }
    await playCoinChime();
  }, [playCoinChime, settings.sound, settings.soundUrl]);

  const speak = useCallback((donation: Donation) => new Promise<void>(resolve => {
    if (!settings.tts || !('speechSynthesis' in window)) return resolve();
    const synth = window.speechSynthesis;
    const voices = synth.getVoices();
    const thaiVoice = voices.find(v => v.lang.toLowerCase().startsWith('th') && /siri|google|premwadee|female|หญิง/i.test(v.name))
      || voices.find(v => v.lang.toLowerCase().startsWith('th'));
    const speech = new SpeechSynthesisUtterance(
      `${donation.name || 'ผู้ไม่ประสงค์ออกนาม'} ส่งมา ${donation.amount || 0} บาท ${donation.message || ''}`
    );
    if (thaiVoice) speech.voice = thaiVoice;
    speech.lang = 'th-TH';
    speech.rate = 0.95;
    speech.pitch = 1.05;
    speech.volume = 1;
    let finished = false;
    let hasStarted = false;
    const done = () => { if (!finished) { finished = true; window.clearTimeout(fallback); window.clearInterval(checkSpeakingInterval); resolve(); } };
    const checkSpeakingInterval = window.setInterval(() => { if (synth.speaking) hasStarted = true; else if (hasStarted) done(); }, 300);
    const fallback = window.setTimeout(done, Math.max(10000, speech.text.length * 250));
    speech.onend = done;
    speech.onerror = done;
    synth.cancel();
    synth.speak(speech);
  }), [settings.tts]);

  const runNext = useCallback(async () => {
    if (playing.current || queue.current.length === 0) return;
    playing.current = true;
    const donation = queue.current.shift()!;
    setCurrent(donation);
    setVisible(true);
    await playEffect();
    await speak(donation);
    await wait(Math.max(1500, Math.min(30000, settings.duration * 1000)));
    setVisible(false);
    await wait(500);
    setCurrent(null);
    playing.current = false;
    void runNext();
  }, [playEffect, speak]);

  const enqueue = useCallback((donation: Donation) => {
    queue.current.push(donation);
    void runNext();
  }, [runNext]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setSettings({
      title: params.get('title') || 'ขอบคุณที่โดเนท!',
      duration: Number(params.get('duration')) || 6,
      theme: params.get('theme') || 'lime',
      tts: params.get('tts') !== '0',
      sound: params.get('sound') !== '0',
      gif: params.get('gif') || '',
      soundUrl: params.get('soundUrl') || '',
    });
    setIsObs(Boolean((window as Window & { obsstudio?: unknown }).obsstudio));
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'minhodonate:donation' && event.data.donation) enqueue(event.data.donation);
    };
    const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('minhodonate-alert') : null;
    if (channel) channel.onmessage = event => enqueue(event.data?.donation || event.data);
    window.addEventListener('message', receive);
    return () => {
      window.removeEventListener('message', receive);
      channel?.close();
      window.speechSynthesis?.cancel();
      effectAudio.current?.pause();
      void audio.current?.close();
    };
  }, [enqueue]);

  const test = () => enqueue(samples[Math.floor(Math.random() * samples.length)]);

  return (
    <main className={`donation-overlay theme-${settings.theme}`}>
      <div className={`donation-alert ${visible ? 'is-visible' : ''}`}>
        {settings.gif && <img className="donation-alert-gif" src={settings.gif} alt="" />}
        <div className="donation-alert-title">
          <span className="donation-alert-name">{current?.name || 'ผู้สนับสนุน'}</span>
          {' ส่งมา '}
          <span className="donation-alert-amount">{(current?.amount || 0).toLocaleString('th-TH')}฿</span>
        </div>
        {current?.message?.trim() && <div className="donation-alert-message">{current.message}</div>}
      </div>
      {!isObs && <button className="donation-alert-test" onClick={test}>🔔 ทดสอบ Alert + เสียง</button>}
      <style jsx>{`
        :global(html),:global(body){background:transparent!important;background-color:transparent!important;overflow:hidden;width:100%;height:100%}.donation-overlay{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:20px;background:transparent;overflow:hidden;pointer-events:none}
        .donation-alert{display:flex;flex-direction:column;align-items:center;text-align:center;width:100%;max-width:900px;opacity:0;transform:scale(.7);transition:opacity .4s ease,transform .4s cubic-bezier(.34,1.56,.64,1);pointer-events:none}
        .donation-alert.is-visible{opacity:1;transform:scale(1)}
        .donation-alert-gif{width:140px;height:140px;object-fit:contain;margin-bottom:8px;filter:drop-shadow(0 6px 12px rgba(0,0,0,.7))}
        .donation-alert-title{font-size:48px;font-weight:800;line-height:1.2;color:#fff;-webkit-text-stroke:2.5px #000;paint-order:stroke fill;text-shadow:0 4px 12px rgba(0,0,0,.9);overflow-wrap:anywhere}
        .donation-alert-name{color:#f59e0b}
        .donation-alert-amount{color:#38bdf8}
        .donation-alert-message{margin-top:8px;font-size:32px;font-weight:700;line-height:1.3;color:#fff;background:transparent;border:0;-webkit-text-stroke:2px #000;paint-order:stroke fill;text-shadow:0 3px 10px rgba(0,0,0,.9);overflow-wrap:anywhere}
        .theme-purple .donation-alert-amount{color:#c084fc}.theme-blue .donation-alert-amount{color:#38bdf8}.theme-pink .donation-alert-amount{color:#f9a8d4}
        .donation-alert-test{position:fixed;right:24px;bottom:24px;pointer-events:auto;border:0;border-radius:12px;padding:12px 20px;background:#2563eb;color:white;font-size:16px;font-weight:800;box-shadow:0 6px 16px #2563eb55}
        @media(max-width:600px){.donation-alert-title{font-size:32px;-webkit-text-stroke:2px #000}.donation-alert-message{font-size:22px;-webkit-text-stroke:1.5px #000}}
      `}</style>
    </main>
  );
}
