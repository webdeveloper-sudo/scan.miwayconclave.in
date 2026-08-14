import type { Metadata, Viewport } from 'next';
import { config } from '@fortawesome/fontawesome-svg-core';
import '@fortawesome/fontawesome-svg-core/styles.css';
import './globals.css';
import AuthGate from '@/components/AuthGate';

// Prevent Font Awesome from adding its CSS automatically
config.autoAddCss = false;

export const metadata: Metadata = {
  title: 'MIWAY Conclave 2026 | QR Attendance & Pass System',
  description:
    'Official Attendance Verification, QR Scanner & Delegate Management System for MIWAY Conclave 2026.',
  icons: {
    icon: '/favicon.svg',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#050E1A',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full bg-[#050E1A] text-slate-100 antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,800;1,600&family=Poppins:wght@300;400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col font-sans bg-[#050E1A] text-slate-100 selection:bg-[#1565C0] selection:text-white">
        <AuthGate>{children}</AuthGate>
      </body>
    </html>
  );
}
