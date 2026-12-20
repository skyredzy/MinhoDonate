import { EdgeTTS } from 'edge-tts-universal';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EDGE_VOICES: Record<string, string> = {
  premwadee: 'th-TH-PremwadeeNeural',
  niwat: 'th-TH-NiwatNeural',
};
const BOTNOI_SPEAKERS: Record<string, string> = {
  'botnoi-ava': '8',
  'botnoi-smoke': '4',
  'botnoi-bow': '23',
  'botnoi-neo': '13',
};
const ALLOWED_VOICES = new Set([...Object.keys(EDGE_VOICES), 'siri', ...Object.keys(BOTNOI_SPEAKERS)]);

function splitTextIntoChunks(text: string, maxLength = 180): string[] {
  const chunks: string[] = [];
  let current = '';
  for (const word of text.split(/(\\s+)/)) {
    if (!word) continue;
    if ((current + word).length <= maxLength) {
      current += word;
      continue;
    }
    if (current.trim()) chunks.push(current.trim());
    current = '';
    if (word.length > maxLength) {
      for (let i = 0; i < word.length; i += maxLength) chunks.push(word.slice(i, i + maxLength));
    } else current = word;
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

async function synthesizeGoogleThai(text: string): Promise<Buffer> {
  const parts: Buffer[] = [];
  for (const chunk of splitTextIntoChunks(text, 180)) {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(chunk)}&tl=th&client=tw-ob`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
        Referer: 'https://translate.google.com/',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error(`Google TTS HTTP ${response.status}`);
    const part = Buffer.from(await response.arrayBuffer());
    if (!part.length) throw new Error('Google TTS ส่งไฟล์เสียงว่างเปล่า');
    parts.push(part);
  }
  return Buffer.concat(parts);
}

async function synthesizeBotnoi(text: string, speaker: string, apiKey: string): Promise<Buffer> {
  const response = await fetch('https://api-voice.botnoi.ai/openapi/v1/generate_audio_v2', {
    method: 'POST',
    headers: { 'botnoi-token': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, speaker, volume: 1, speed: 1, type_media: 'mp3', save_file: 'True', language: 'th' }),
    signal: AbortSignal.timeout(60000),
    cache: 'no-store',
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = typeof data?.message === 'string' ? data.message : typeof data?.detail === 'string' ? data.detail : 'Botnoi API HTTP ' + response.status;
    throw new Error(detail);
  }
  if (typeof data?.audio_url !== 'string' || !data.audio_url.startsWith('https://')) throw new Error('Botnoi ไม่ส่ง audio_url กลับมา');
  const audioResponse = await fetch(data.audio_url, { cache: 'no-store', signal: AbortSignal.timeout(30000) });
  if (!audioResponse.ok) throw new Error('ดาวน์โหลดไฟล์เสียงจาก Botnoi ไม่สำเร็จ (' + audioResponse.status + ')');
  const audioBuffer = Buffer.from(await audioResponse.arrayBuffer());
  if (!audioBuffer.length) throw new Error('Botnoi ส่งไฟล์เสียงว่างเปล่า');
  return audioBuffer;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const text = (searchParams.get('text') || '').trim();
  const voice = (searchParams.get('voice') || 'premwadee').toLowerCase();
  if (!text) return Response.json({ error: 'กรุณาระบุข้อความ text' }, { status: 400 });
  if (text.length > 500) return Response.json({ error: 'ข้อความยาวเกิน 500 ตัวอักษร' }, { status: 413 });
  if (!ALLOWED_VOICES.has(voice)) return Response.json({ error: 'ไม่พบเสียงที่เลือก' }, { status: 400 });

  try {
    let audioBuffer: Buffer;
    let engine = 'node-gtts';
    if (BOTNOI_SPEAKERS[voice]) {
      const apiKey = process.env.BOTNOI_API_KEY;
      if (!apiKey) return Response.json({ error: 'ยังไม่ได้ตั้งค่า BOTNOI_API_KEY ใน Vercel' }, { status: 503 });
      audioBuffer = await synthesizeBotnoi(text, BOTNOI_SPEAKERS[voice], apiKey);
      engine = 'botnoi-v2';
    } else if (voice === 'siri') {
      // Google Translate Thai TTS; this is not Apple's native Siri voice.
      audioBuffer = await synthesizeGoogleThai(text);
      engine = 'google-translate-tts';
    } else {
      engine = 'edge-tts-universal';
      try {
        const tts = new EdgeTTS(text, EDGE_VOICES[voice]);
        const result = await Promise.race([
          tts.synthesize(),
          new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Edge TTS timeout')), 15000)),
        ]);
        audioBuffer = Buffer.from(await result.audio.arrayBuffer());
      } catch (edgeError) {
        console.error('[api/tts] Edge TTS failed; using Botnoi Ava fallback:', edgeError);
        const apiKey = process.env.BOTNOI_API_KEY;
        if (!apiKey) throw new Error('Edge TTS ใช้งานไม่ได้และยังไม่ได้ตั้งค่า BOTNOI_API_KEY');
        audioBuffer = await synthesizeBotnoi(text, '8', apiKey);
        engine = 'botnoi-v2-fallback';
      }
    }
    if (!audioBuffer.length) throw new Error('ได้ไฟล์เสียงว่างเปล่า');
    return new Response(new Uint8Array(audioBuffer), {
      status: 200,
      headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': String(audioBuffer.length), 'Cache-Control': 'no-store, max-age=0', 'X-Content-Type-Options': 'nosniff', 'X-TTS-Voice': voice, 'X-TTS-Engine': engine },
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error('[api/tts] synthesis failed:', detail);
    return Response.json({ error: 'สร้างเสียงไม่สำเร็จ: ' + detail.slice(0, 180) }, { status: 502 });
  }
}
