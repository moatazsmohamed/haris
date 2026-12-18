import type { Metadata } from 'next';
import { IBM_Plex_Sans_Arabic, Inter } from 'next/font/google';
import './globals.css';

const plexArabic = IBM_Plex_Sans_Arabic({
    subsets: ['arabic', 'latin'],
    weight: ['400', '500', '600', '700'],
    variable: '--font-plex-arabic',
    display: 'swap',
});

const inter = Inter({
    subsets: ['latin'],
    variable: '--font-inter',
    display: 'swap',
});

export const metadata: Metadata = {
    title: 'حارس — فحص أمان المواقع بالعربي',
    description:
        'حارس بيفحص موقعك بعد ما تثبت ملكيته، وبيطلع تقرير عربي بدرجة من ١٠٠ وشرح لكل نقطة وخطوات إصلاح.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="ar" dir="rtl" className={`${plexArabic.variable} ${inter.variable}`}>
            <body>{children}</body>
        </html>
    );
}
