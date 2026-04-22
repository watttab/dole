import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'DOLE Smart Sandbox',
  description: 'Deep Data Collection and GIS system for DOLE Smart Village',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <div className="app-container">
          {children}
        </div>
      </body>
    </html>
  );
}
