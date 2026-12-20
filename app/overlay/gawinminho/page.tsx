'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type Donation = { name?: string; amount?: number; message?: string; gif?: string };
type AlertSettings = { title: string; duration: number; theme: string; tts: boolean; sound: boolean; gif: string; soundUrl: string; style: string; pos: string; min: number; preview: boolean };

const samples: Donation[] = [
  { name: 'โทนี่', amount: 500, message: 'ติดตามมานานแล้วครับ FC มาก ๆ ครับ สู้ๆ นะครับผม' },
  { name: 'NongSom_TH', amount: 100, message: 'สู้ๆ นะครับพี่ ไลฟ์สนุกมาก!' },
  { name: 'คุณชายสายเปย์', amount: 1000, message: 'เอาไปซื้อน้ำกินครับ อย่าลืมพักผ่อนด้วย' },
];

const wait = (ms: number) => new Promise<void>(resolve => window.setTimeout(resolve, ms));

export default function DonationOverlay() {
  const [settings, setSettings] = useState<AlertSettings>({
    title: 'ขอบคุณที่โดเนท!', duration: 6, theme: 'lime', tts: true, sound: true, gif: '', soundUrl: '', style: 'main', pos: 'center', min: 0, preview: false,
  });
  const minRef = useRef(0);
  const [current, setCurrent] = useState<Donation | null>(null);
  const [shownAmount, setShownAmount] = useState(0);
  const [visible, setVisible] = useState(false);
  const [isObs, setIsObs] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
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
      // 5-note melody: C6 E6 G6 E6 C7 (~2 seconds)
      const notes: Array<[number, number, number]> = [
        [1046.5, 0, 0.25], [1318.51, 0.22, 0.25], [1567.98, 0.44, 0.35], [1318.51, 0.78, 0.25], [2093, 1.0, 0.8],
      ];
      notes.forEach(([frequency, offset, length]) => {
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(frequency, now + offset);
        gain.gain.setValueAtTime(0.28, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + length);
        oscillator.connect(gain);
        gain.connect(ctx.destination);
        oscillator.start(now + offset);
        oscillator.stop(now + offset + length);
      });
      await wait(1850);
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

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const loadVoices = useCallback(() => new Promise<SpeechSynthesisVoice[]>(resolve => {
    const synth = window.speechSynthesis;
    const now = synth.getVoices();
    if (now.length) return resolve(now);
    const timer = window.setTimeout(() => resolve(synth.getVoices()), 2000);
    synth.addEventListener('voiceschanged', () => { window.clearTimeout(timer); resolve(synth.getVoices()); }, { once: true });
  }), []);

  // Fallback when the device has no Thai voice installed: stream Thai speech as audio.
  const speakWithAudio = useCallback(async (text: string) => {
    const chunks = text.match(/[\s\S]{1,150}/g) || [];
    for (const chunk of chunks) {
      await new Promise<void>(resolve => {
        const player = new Audio('https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=th&q=' + encodeURIComponent(chunk));
        const timer = window.setTimeout(resolve, 15000);
        const finish = () => { window.clearTimeout(timer); resolve(); };
        player.onended = finish;
        player.onerror = finish;
        const result = player.play();
        if (result) result.catch(finish);
      });
    }
  }, []);

  const speak = useCallback(async (donation: Donation) => {
    if (!settings.tts) return;

    // Read the donor, amount and message together. Still read a donation when
    // the donor leaves the message empty.
    const donorName = (donation.name || 'ผู้สนับสนุน').trim();
    const amount = Math.max(0, Number(donation.amount) || 0);
    const message = (donation.message || '').trim();
    const speechText = [
      'ขอบคุณ',
      donorName,
      'โดเนท',
      amount.toLocaleString('th-TH'),
      'บาท',
      message,
    ].filter(Boolean).join(' ');
    if (!speechText.trim()) return;

    if (!('speechSynthesis' in window)) {
      await speakWithAudio(speechText);
      return;
    }

    const synth = window.speechSynthesis;
    const voices = await loadVoices();
    const thaiVoices = voices.filter(v => v.lang.toLowerCase().replace('_', '-').startsWith('th'));
    const thaiVoice = thaiVoices.find(v => /premwadee|pattara|google|siri|female|หญิง/i.test(v.name)) || thaiVoices[0];

    // Use the browser's Thai voice when available. If not, use the audio fallback.
    if (!thaiVoice) {
      await speakWithAudio(speechText);
      return;
    }

    await new Promise<void>(resolve => {
      const speech = new SpeechSynthesisUtterance(speechText);
      utteranceRef.current = speech;
      speech.voice = thaiVoice;
      speech.lang = thaiVoice.lang || 'th-TH';
      speech.rate = 0.95;
      speech.pitch = 1.05;
      speech.volume = 1;

      let finished = false;
      let started = false;
      let fallbackTimer = 0;
      let startTimer = 0;
      const finish = () => {
        if (finished) return;
        finished = true;
        window.clearTimeout(fallbackTimer);
        window.clearTimeout(startTimer);
        utteranceRef.current = null;
        resolve();
      };

      speech.onstart = () => { started = true; };
      speech.onend = finish;
      speech.onerror = () => {
        // If the browser voice fails before speaking, try the Thai audio fallback.
        if (!started) {
          void speakWithAudio(speechText).finally(finish);
        } else {
          finish();
        }
      };

      fallbackTimer = window.setTimeout(() => {
        if (!started) {
          synth.cancel();
          void speakWithAudio(speechText).finally(finish);
        } else {
          finish();
        }
      }, Math.max(15000, speechText.length * 350));

      synth.cancel();
      synth.resume();
      startTimer = window.setTimeout(() => {
        try {
          synth.speak(speech);
        } catch {
          void speakWithAudio(speechText).finally(finish);
        }
      }, 150);
    });
  }, [settings.tts, loadVoices, speakWithAudio]);

  const countUp = useCallback((target: number) => {
    const startedAt = performance.now();
    const step = (time: number) => {
      const progress = Math.min((time - startedAt) / 800, 1);
      setShownAmount(progress < 1 ? Math.floor(progress * target) : target);
      if (progress < 1) window.requestAnimationFrame(step);
    };
    setShownAmount(0);
    window.requestAnimationFrame(step);
  }, []);

  const runNext = useCallback(async () => {
    if (playing.current || queue.current.length === 0) return;
    playing.current = true;
    const donation = queue.current.shift()!;
    setCurrent(donation);
    setVisible(true);
    countUp(Number(donation.amount) || 0);
    await playEffect();
    await speak(donation);
    await wait(Math.max(1500, Math.min(30000, settings.duration * 1000)));
    setVisible(false);
    await wait(500);
    setCurrent(null);
    playing.current = false;
    void runNext();
  }, [playEffect, speak, settings.duration, countUp]);

  const enqueue = useCallback((donation: Donation) => {
    if ((donation.amount || 0) < minRef.current) return;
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
      style: params.get('style') || 'main',
      pos: params.get('pos') === 'top' ? 'top' : 'center',
      min: Number(params.get('min')) || 0,
      preview: params.get('preview') === '1',
    });
    minRef.current = Number(params.get('min')) || 0;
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

  // Browser/OBS may block audio until a real user interaction. This button
  // unlocks both Web Audio and speech synthesis from a click inside the source.
  const unlockAudio = async () => {
    try {
      const Ctx = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        if (!audio.current) audio.current = new Ctx();
        if (audio.current.state === 'suspended') await audio.current.resume();
        const oscillator = audio.current.createOscillator();
        const gain = audio.current.createGain();
        gain.gain.value = 0.0001;
        oscillator.connect(gain);
        gain.connect(audio.current.destination);
        oscillator.start();
        oscillator.stop(audio.current.currentTime + 0.04);
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const speech = new SpeechSynthesisUtterance('เปิดเสียงแจ้งเตือนแล้ว');
        speech.lang = 'th-TH';
        speech.volume = 1;
        window.speechSynthesis.speak(speech);
      }
      setAudioUnlocked(true);
    } catch {
      setAudioUnlocked(false);
    }
  };

  return (
    <main className={`donation-overlay theme-${settings.theme} style-${settings.style} pos-${settings.pos}`}>
      <div className={`donation-alert ${visible ? 'is-visible' : ''}`}>
        {settings.gif && <img className="donation-alert-gif" src={settings.gif} alt="" />}
        {settings.style === 'chat' && <div className="chat-avatar">{(current?.name || 'ผ').slice(0, 1)}</div>}
        <div className="donation-alert-body">
          <div className="donation-alert-title">
            <span className="donation-alert-name">{current?.name || 'ผู้สนับสนุน'}</span>
            <span className="donation-alert-verb">{' ส่งมา '}</span>
            <span className="donation-alert-amount">{shownAmount.toLocaleString('th-TH')}฿</span>
          </div>
          {current?.message?.trim() && <div className="donation-alert-message">{current.message}</div>}
        </div>
      </div>
      {!audioUnlocked && <button className="donation-alert-test" onClick={unlockAudio}>🔊 คลิกเพื่อเปิดเสียงแจ้งเตือน</button>}
      {audioUnlocked && !isObs && !settings.preview && <button className="donation-alert-test" onClick={test}>🔔 ทดสอบ Alert + เสียง</button>}
      <style jsx>{`
        :global(html),:global(body){background:transparent!important;background-color:transparent!important;overflow:hidden;width:100%;height:100%}.donation-overlay{font-family:'Kanit',sans-serif;position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:20px;background:transparent;overflow:hidden;pointer-events:none}
        .donation-alert{display:flex;flex-direction:column;align-items:center;text-align:center;width:100%;max-width:900px;opacity:0;transform:scale(.7);transition:opacity .4s ease,transform .4s cubic-bezier(.34,1.56,.64,1);pointer-events:none}
        .donation-alert.is-visible{opacity:1;transform:scale(1)}
        .donation-alert-gif{width:140px;height:140px;object-fit:contain;margin-bottom:8px;filter:drop-shadow(0 6px 12px rgba(0,0,0,.7))}
        .donation-alert-title{font-size:48px;font-weight:800;line-height:1.2;color:#fff;-webkit-text-stroke:2.5px #000;paint-order:stroke fill;text-shadow:0 4px 12px rgba(0,0,0,.9);overflow-wrap:anywhere}
        .donation-alert-name{color:#f59e0b}
        .donation-alert-amount{color:#38bdf8}
        .donation-alert-message{margin-top:8px;font-size:32px;font-weight:700;line-height:1.3;color:#fff;background:transparent;border:0;-webkit-text-stroke:2px #000;paint-order:stroke fill;text-shadow:0 3px 10px rgba(0,0,0,.9);overflow-wrap:anywhere}
        .theme-purple .donation-alert-amount{color:#c084fc}.theme-blue .donation-alert-amount{color:#38bdf8}.theme-pink .donation-alert-amount{color:#f9a8d4}

        .pos-top{align-items:flex-start}
        .style-flex .donation-alert{flex-direction:row;align-items:center;justify-content:center;gap:16px;text-align:left}
        .style-flex .donation-alert-gif{margin:0;width:110px;height:110px}
        .style-flex .donation-alert-title{font-size:40px}.style-flex .donation-alert-message{font-size:26px}
        .style-notification .donation-alert{flex-direction:row;align-items:center;gap:14px;text-align:left;max-width:520px;background:rgba(15,17,28,.92);border:1px solid rgba(255,255,255,.18);border-radius:18px;padding:16px 20px;box-shadow:0 12px 32px rgba(0,0,0,.45)}
        .style-notification .donation-alert-gif{width:64px;height:64px;margin:0}
        .style-notification .donation-alert-title{font-size:24px;-webkit-text-stroke:0;text-shadow:none}
        .style-notification .donation-alert-message{font-size:18px;font-weight:500;-webkit-text-stroke:0;text-shadow:none;color:#d6d9e6}
        .style-lower{align-items:flex-end}
        .style-lower .donation-alert{flex-direction:row;align-items:center;gap:16px;text-align:left;max-width:760px;background:linear-gradient(90deg,rgba(15,17,28,.95),rgba(15,17,28,.7));border-left:6px solid #38bdf8;border-radius:10px;padding:14px 22px;transform:translateY(40px)}
        .style-lower .donation-alert.is-visible{transform:translateY(0)}
        .style-lower .donation-alert-gif{width:72px;height:72px;margin:0}
        .style-lower .donation-alert-title{font-size:28px;-webkit-text-stroke:0;text-shadow:none}
        .style-lower .donation-alert-message{font-size:20px;font-weight:500;-webkit-text-stroke:0;text-shadow:none;color:#d6d9e6}
        .style-chat .donation-alert{flex-direction:row;align-items:flex-start;gap:12px;text-align:left;max-width:560px}
        .chat-avatar{flex:none;width:52px;height:52px;border-radius:50%;background:#2563eb;color:#fff;font-size:24px;font-weight:800;display:flex;align-items:center;justify-content:center}
        .style-chat .donation-alert-body{background:rgba(255,255,255,.95);border-radius:4px 20px 20px 20px;padding:12px 18px;box-shadow:0 8px 24px rgba(0,0,0,.4)}
        .style-chat .donation-alert-title{font-size:20px;-webkit-text-stroke:0;text-shadow:none;color:#111}
        .style-chat .donation-alert-message{font-size:20px;font-weight:500;-webkit-text-stroke:0;text-shadow:none;color:#222;margin-top:4px}
        .style-big .donation-alert-title{display:flex;flex-direction:column;align-items:center;font-size:28px}
        .style-big .donation-alert-amount{order:-1;font-size:110px;line-height:1;-webkit-text-stroke:4px #000}
        .style-big .donation-alert-verb{display:none}
        .style-big .donation-alert-message{font-size:26px}
        .donation-alert-test{position:fixed;right:24px;bottom:24px;pointer-events:auto;border:0;border-radius:12px;padding:12px 20px;background:#2563eb;color:white;font-size:16px;font-weight:800;box-shadow:0 6px 16px #2563eb55}
        @media(max-width:600px){.donation-alert-title{font-size:32px;-webkit-text-stroke:2px #000}.donation-alert-message{font-size:22px;-webkit-text-stroke:1.5px #000}}
      `}</style>
    </main>
  );
}
