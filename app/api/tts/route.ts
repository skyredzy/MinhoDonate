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
  // Keep it server-only; never ship this dependency to the browser.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const gTTS = require('node-gtts');
  const tts = gTTS('th');
  const stream = tts.stream(text);
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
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
    if (voice === 'siri') {
      audioBuffer = await synthesizeGoogleThai(text);
    } else {
      const tts = new EdgeTTS(text, EDGE_VOICES[voice]);
      const result = await tts.synthesize();
      audioBuffer = Buffer.from(await result.audio.arrayBuffer());
    }

    if (!audioBuffer.length) {
      return Response.json({ error: 'สร้างไฟล์เสียงไม่สำเร็จ' }, { status: 502 });
    }

    return new Response(new Uint8Array(audioBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': String(audioBuffer.length),
        'Cache-Control': 'no-store, max-age=0',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('[api/tts] synthesis failed:', error);
    return Response.json({ error: 'ไม่สามารถสร้างเสียงอ่านข้อความได้ในขณะนี้' }, { status: 502 });
  }
}
