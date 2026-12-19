import type { Metadata } from 'next';
import { Cairo, Inter } from 'next/font/google';
import './globals.css';

const cairo = Cairo({
    subsets: ['arabic', 'latin'],
    weight: ['400', '500', '600', '700'],
    variable: '--font-cairo',
    display: 'swap',
});

const inter = Inter({
    subsets: ['latin'],
    variable: '--font-inter',
    display: 'swap',
});

export const metadata: Metadata = {
    metadataBase: new URL('https://haris.app'),
    title: 'حارس — فحص أمان المواقع بالعربي',
    description:
        'حارس بيفحص موقعك بعد ما تثبت ملكيته، وبيطلع تقرير عربي بدرجة من ١٠٠ وشرح لكل نقطة وخطوات إصلاح.',
    applicationName: 'حارس',
    openGraph: {
        title: 'حارس — فحص أمان المواقع بالعربي',
        locale: 'ar_EG',
        type: 'website',
        images: [
            {
                url: '/brand/haris-og.jpg',
                width: 1280,
                height: 668,
                alt: 'حارس — فحص أمان المواقع بالعربي',
            },
        ],
    },
    twitter: {
        card: 'summary_large_image',
        title: 'حارس — فحص أمان المواقع بالعربي',
        description:
            'حارس بيفحص موقعك بعد ما تثبت ملكيته، وبيطلع تقرير عربي بدرجة من ١٠٠ وشرح لكل نقطة وخطوات إصلاح.',
        images: ['/brand/haris-og.jpg'],
    },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="ar" dir="rtl" data-scroll-behavior="smooth" className={`${cairo.variable} ${inter.variable}`}>
            <body>{children}</body>
        </html>
    );
}
