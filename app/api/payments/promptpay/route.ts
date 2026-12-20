import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { anyId } from 'promptparse/generate';

export const runtime = 'nodejs';

const MAX_AMOUNT = 100000;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const amount = Number(body?.amount);

    if (!Number.isFinite(amount) || amount < 1 || amount > MAX_AMOUNT) {
      return NextResponse.json({ error: 'จำนวนเงินต้องอยู่ระหว่าง 1 ถึง 100,000 บาท' }, { status: 400 });
    }

    const target = process.env.PROMPTPAY_TARGET?.replace(/\D/g, '');
    const type = process.env.PROMPTPAY_TYPE;

    if (!target || !['MSISDN', 'NATID'].includes(type || '')) {
      return NextResponse.json(
        { error: 'เจ้าของช่องยังไม่ได้ตั้งค่า PromptPay ในระบบหลังบ้าน' },
        { status: 503 },
      );
    }

    if (type === 'MSISDN' && !/^0[0-9]{9}$/.test(target)) {
      return NextResponse.json({ error: 'รูปแบบเบอร์ PromptPay ในระบบไม่ถูกต้อง' }, { status: 500 });
    }
    if (type === 'NATID' && !/^[0-9]{13}$/.test(target)) {
      return NextResponse.json({ error: 'รูปแบบเลข PromptPay ในระบบไม่ถูกต้อง' }, { status: 500 });
    }

    const payload = anyId({ type: type as 'MSISDN' | 'NATID', target, amount });
    const qrDataUrl = await QRCode.toDataURL(payload, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 360,
      color: { dark: '#111111', light: '#ffffff' },
    });

    return NextResponse.json({
      method: 'promptpay',
      amount: Number(amount.toFixed(2)),
      qrDataUrl,
      expiresInSeconds: 600,
      note: 'QR นี้ใช้สำหรับชำระเงินเท่านั้น การสร้าง QR ไม่ได้ยืนยันว่ามีการโอนเงินแล้ว',
    });
  } catch {
    return NextResponse.json({ error: 'ไม่สามารถสร้าง QR ได้ในขณะนี้' }, { status: 500 });
  }
}
