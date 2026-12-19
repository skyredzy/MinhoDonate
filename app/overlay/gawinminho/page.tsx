'use client';

import { useEffect, useState } from 'react';

export default function DonationOverlay() {
  const [showTest, setShowTest] = useState(false);
  useEffect(() => {
    setShowTest(new URLSearchParams(window.location.search).get('test') === '1');
  }, []);
  return <main className="donation-overlay-root">
    {showTest && <div className="overlay-demo-alert"><div className="overlay-demo-icon">♥</div><div><small>ขอบคุณที่โดเนท!</small><strong>ผู้สนับสนุน <em>สนับสนุน ฿100</em></strong><p>ขอให้สตรีมสนุกนะครับ เป็นกำลังใจให้เสมอ 🤍</p></div></div>}
  </main>;
}
