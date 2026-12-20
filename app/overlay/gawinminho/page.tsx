'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type Donation = { name?: string; amount?: number; message?: string };
type AlertSettings = { title: string; duration: number; theme: string; tts: boolean; sound: boolean; gif: string; soundUrl: string };

const samples: Donation[] = [
  { name: 'NongSom_TH', amount: 100, message: 'สู้ๆ นะครับพี่ ไลฟ์สนุกมาก!' },
  { name: 'คุณชายสายเปย์', amount: 500, message: 'เอาไปซื้อน้ำกินครับ อย่าลืมพักผ่อนด้วย' },
  { name: 'Guest99', amount: 20, message: '' },
];

export default function DonationOverlay() {
  const [settings, setSettings] = useState<AlertSettings>({
    title: 'ขอบคุณที่โดเนท!', duration: 6, theme: 'lime', tts: true, sound: true, gif: '', soundUrl: '',
  });
  const [current, setCurrent] = useState<Donation | null>(null);
  const [visible, setVisible] = useState(false);
  const [testMode, setTestMode] = useState(false);
  const [isObs, setIsObs] = useState(false);
  const queue = useRef<Donation[]>([]);
  const playing = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audio = useRef<AudioContext | null>(null);\n  const effectAudio = useRef<HTMLAudioElement | null>(null);\n  const thaiVoice = useRef<SpeechSynthesisVoice | null>(null);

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

  const playDonateEffect = useCallback(async () => {
    if (settings.soundUrl) {
      try {
        if (!effectAudio.current) effectAudio.current = new Audio();
        effectAudio.current.src = settings.soundUrl;
        effectAudio.current.currentTime = 0;
        effectAudio.current.volume = 0.7;
        await effectAudio.current.play();
        await new Promise<void>(resolve => {
          const audioEl = effectAudio.current!;
          if (audioEl.ended) return resolve();
          audioEl.onended = () => resolve();
          audioEl.onerror = () => resolve();
        });
        return;
      } catch { /* Fall back to the built-in chime if the custom audio cannot play. */ }
    }
    await playChime();
    await new Promise(resolve => setTimeout(resolve, 650));
  }, [playChime, settings.soundUrl]);

  const speak = useCallback((donation: Donation) => new Promise<void>(resolve => {
    if (!settings.tts || !('speechSynthesis' in window)) return resolve();
    const synth = window.speechSynthesis;
    const voices = synth.getVoices();
    const preferred = voices.find(v => v.lang.toLowerCase().startsWith('th') && /siri|google|premwadee|female|หญิง/i.test(v.name))
      || voices.find(v => v.lang.toLowerCase().startsWith('th'));
    thaiVoice.current = preferred || null;
    synth.cancel();
    const speech = new SpeechSynthesisUtterance(
      `${donation.name || 'ผู้ไม่ประสงค์ออกนาม'} โดเนทมา ${donation.amount || 0} บาท ${donation.message || ''}`
    );
    if (thaiVoice.current) speech.voice = thaiVoice.current;
    speech.lang = 'th-TH';
    speech.pitch = 1.1;
    speech.rate = 1;
    speech.volume = 1;
    speech.onend = () => resolve();
    speech.onerror = () => resolve();
    synth.speak(speech);
  }), [settings.tts]);

  const runNext = useCallback(async () => {
    if (playing.current || queue.current.length === 0) return;
    playing.current = true;
    const donation = queue.current.shift()!;
    setCurrent(donation);
    setVisible(true);
    await playDonateEffect();
    await speak(donation);
    await new Promise(resolve => setTimeout(resolve, 1500));
    setVisible(false);
    await new Promise(resolve => setTimeout(resolve, 600));
    playing.current = false;
    setCurrent(null);
    runNext();
  }, [playDonateEffect, speak]);
