import React from 'react';
import type { Metadata } from 'next';
import Experience from '../demo/Experience';

export const metadata: Metadata = {
  title: 'Stride — The Operating System for Hackathons',
  description:
    'Explore event management, project reviews and transparent scores in the Stride interactive demo.',
  keywords: [
    'hackathon management software',
    'hackathon platform',
    'transparent judging',
    'organizer dashboard',
    'git commit verification',
    'Stride',
  ],
  openGraph: {
    title: 'Stride — The Operating System for Hackathons',
    description: 'Explore a hackathon as an organizer, participant, judge or administrator.',
    type: 'website',
    siteName: 'Stride',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Stride — The Operating System for Hackathons',
    description:
      'Explore event management, project reviews and transparent scores in the Stride interactive demo.',
  },
};

export default function LandingPage() {
  return <Experience landing />;
}
