import React from 'react';
import './globals.css';
import './palette.css';
import '../demo/demo.css';
import '../demo/stride.css';
import '../demo/desk.css';
import { AuthProvider, QueryProvider } from '../providers';
import localFont from 'next/font/local';

const plexSans = localFont({
  src: './fonts/ibm-plex-sans-latin-wght-normal.woff2',
  weight: '100 700',
  variable: '--font-stride',
});
const ibmPlexMono = localFont({
  src: [
    { path: './fonts/ibm-plex-mono-latin-400-normal.woff2', weight: '400' },
    { path: './fonts/ibm-plex-mono-latin-500-normal.woff2', weight: '500' },
    { path: './fonts/ibm-plex-mono-latin-600-normal.woff2', weight: '600' },
  ],
  variable: '--font-ibm-plex-mono',
});
export const metadata = {
  title: 'Stride — Hackathon management',
  description: 'Run registration, project submissions and judging for your hackathon.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${plexSans.variable} ${ibmPlexMono.variable}`}>
      <body className="min-h-screen antialiased font-body">
        <QueryProvider>
          <AuthProvider>{children}</AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
