import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { colors } from '@vibe/shared';

export const metadata: Metadata = {
  title: 'VIBE Admin',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          background: colors.bg,
          color: colors.text,
          fontFamily: 'Inter, system-ui, sans-serif',
        }}
      >
        {children}
      </body>
    </html>
  );
}
