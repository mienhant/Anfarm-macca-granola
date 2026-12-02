import type { Metadata } from 'next';
import { Be_Vietnam_Pro, Lora } from 'next/font/google';
import './globals.css';

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-be-vietnam-pro',
});

const lora = Lora({
  subsets: ['latin', 'vietnamese'],
  weight: ['500', '600', '700'],
  variable: '--font-lora',
});

export const metadata: Metadata = {
  title: 'Anfarm — Hạt Macca Kbang & Granola Siêu Hạt Tự Nhiên',
  description:
    'Đặt mua Hạt Macca Kbang và Granola Siêu Hạt nguyên chất, thơm giòn tự nhiên, giao hàng tận nơi.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${beVietnamPro.variable} ${lora.variable}`}>
      <body className="min-h-screen bg-cream-50 font-sans text-nut-900 antialiased selection:bg-sage-200 selection:text-nut-900">
        {children}
      </body>
    </html>
  );
}
