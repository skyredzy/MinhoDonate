import './globals.css';
import type { Metadata } from 'next';
export const viewport = { width: "device-width", initialScale: 1 };
export const metadata: Metadata = { title: 'MinhoDonate — Support GawinMinho', description: 'สนับสนุน GawinMinho ผ่าน MinhoDonate' };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="th"><head><link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" /><link href="https://fonts.googleapis.com/css2?family=Kanit:wght@400;500;600;700;800&display=swap" rel="stylesheet" /></head><body>{children}</body></html>; }