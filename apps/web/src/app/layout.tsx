import React from 'react';
import './globals.css';
import './palette.css';
import '../demo/demo.css';
import '../demo/stride.css';
import '../demo/desk.css';
import { AuthProvider, QueryProvider } from '../providers';
import localFont from 'next/font/local';

const baloo = localFont({
  src: './fonts/baloo-2-latin-wght-normal.woff2',
  weight: '400 800',
  variable: '--font-baloo',
});
const dmSans = localFont({
  src: './fonts/dm-sans-latin-wght-normal.woff2',
  weight: '100 1000',
  variable: '--font-dm-sans',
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
  title: 'Stride — The Hackathon Operating System',
  description:
    'One platform to create, manage, judge and run your entire hackathon — without the chaos.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${baloo.variable} ${dmSans.variable} ${ibmPlexMono.variable}`}>
      <body className="min-h-screen antialiased font-body">
        <QueryProvider>
          <AuthProvider>{children}</AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
