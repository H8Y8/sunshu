import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
    title: '孫叔追逐戰 | Sun Shu Chase',
    description: '一款手機限定的即時動作追逐遊戲。靠移動與 Flash 撐越久，分數越高！',
    keywords: ['遊戲', '追逐', '動作', '手機遊戲', 'Flash'],
};

export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 1,
    userScalable: false,
    viewportFit: 'cover',
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="zh-TW">
            <body className="bg-dark-900 text-white antialiased">
                {children}
            </body>
        </html>
    );
}
