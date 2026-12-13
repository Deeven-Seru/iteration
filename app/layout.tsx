import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Iteration — Office Suite',
  description: 'Documents, spreadsheets, and presentations.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
