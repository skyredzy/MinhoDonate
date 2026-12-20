import { EdgeTTS } from 'edge-tts-universal';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EDGE_VOICES: Record<string, string> = {
  premwadee: 'th-TH-PremwadeeNeural',
  niwat: 'th-TH-NiwatNeural',
};

const ALLOWED_VOICES = new Set(['premwadee', 'niwat', 'siri']);

async function synthesizeGoogleThai(text: string): Promise<Buffer> {
  // node-gtts is CommonJS and exposes a factory: require('node-gtts')('th').
  // Split longer alerts to stay within Google Translate TTS request limits.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const gTTS = require('node-gtts');
  const chunks = text.match(/[\s\S]{1,150}/g) || [];
  const audioParts: Buffer[] = [];
  for (const chunk of chunks) {
    const tts = gTTS('th');
    const stream = tts.stream(chunk);
    const buffers: Buffer[] = [];
    for await (const part of stream) {
      buffers.push(Buffer.isBuffer(part) ? part : Buffer.from(part));
    }
    audioParts.push(Buffer.concat(buffers));
  }
  return Buffer.concat(audioParts);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const text = (searchParams.get('text') || '').trim();
  const voice = (searchParams.get('voice') || 'premwadee').toLowerCase();

  if (!text) {
    return Response.json({ error: 'กรุณาระบุข้อความ text' }, { status: 400 });
  }
  if (text.length > 1000) {
    return Response.json({ error: 'ข้อความยาวเกิน 1000 ตัวอักษร' }, { status: 413 });
  }
  if (!ALLOWED_VOICES.has(voice)) {
    return Response.json({ error: 'ไม่พบเสียงที่เลือก' }, { status: 400 });
  }

  try {
    let audioBuffer: Buffer;
    let engine = 'node-gtts';
    if (voice === 'siri') {
      audioBuffer = await synthesizeGoogleThai(text);
    } else {
      engine = 'edge-tts-universal';
      try {
        const tts = new EdgeTTS(text, EDGE_VOICES[voice]);
        const result = await Promise.race([
          tts.synthesize(),
          new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Edge TTS timeout')), 15000)),
        ]);
        audioBuffer = Buffer.from(await result.audio.arrayBuffer());
        if (!audioBuffer.length) throw new Error('Edge TTS returned an empty audio file');
      } catch (edgeError) {
        console.error('[api/tts] Edge TTS failed; using Google Thai fallback:', edgeError);
        audioBuffer = await synthesizeGoogleThai(text);
        engine = 'node-gtts-fallback';
      }
    }

    if (!audioBuffer.length) {
      return Response.json({ error: 'สร้างไฟล์เสียงไม่สำเร็จ กรุณาลองใหม่' }, { status: 502 });
    }

    return new Response(new Uint8Array(audioBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': String(audioBuffer.length),
        'Cache-Control': 'no-store, max-age=0',
        'X-Content-Type-Options': 'nosniff',
        'X-TTS-Voice': voice,
        'X-TTS-Engine': engine,
      },
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error('[api/tts] synthesis failed:', detail, error);
    return Response.json({ error: 'สร้างเสียงไม่สำเร็จ: ' + detail.slice(0, 180) }, { status: 502 });
  }
}
