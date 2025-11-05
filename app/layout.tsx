import './globals.css';
import type { ReactNode } from 'react';

export const metadata = {
  title: 'Personal Agent',
  description: 'Schedule, mail, and remind your daily tasks.'
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="container">
          <header>
            <h1>Personal Agent</h1>
            <p className="subtitle">Your daily scheduler, mailer, and reminder</p>
          </header>
          <main>{children}</main>
          <footer>
            <small>Server reminders {process.env.KV_REST_API_URL ? 'enabled' : 'disabled'} ? Emails {process.env.RESEND_API_KEY ? 'enabled' : 'disabled'}</small>
          </footer>
        </div>
      </body>
    </html>
  );
}
