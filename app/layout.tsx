import './globals.css';
import type { Metadata } from 'next';
export const viewport = { width: "device-width", initialScale: 1 };
export const metadata: Metadata = { title: 'MinhoDonate — Support GawinMinho', description: 'สนับสนุน GawinMinho ผ่าน MinhoDonate' };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="th"><body>{children}</body></html>; }