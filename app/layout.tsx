import type { Metadata } from 'next';
import { config } from '@fortawesome/fontawesome-svg-core';
import '@fortawesome/fontawesome-svg-core/styles.css';
import './globals.css';

// Prevent Font Awesome from adding its CSS automatically since it's imported above
config.autoAddCss = false;

export const metadata: Metadata = {
  title: 'MiWay Conclave | Event Registration & QR Pass System',
  description:
    'Production-ready event registration, QR pass generation, and concurrent attendance management web application.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full bg-slate-950 text-slate-100 antialiased">
      <body className="min-h-full flex flex-col font-sans bg-slate-950 text-slate-100">{children}</body>
    </html>
  );
}
