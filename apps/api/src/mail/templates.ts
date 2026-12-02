import type { MailMessage } from './mail.service';

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function passwordResetEmail(to: string, link: string, ttlMinutes: number): MailMessage {
  const safe = escapeHtml(link);
  return {
    to,
    subject: 'Reset your VIBE password',
    text:
      `Someone asked to reset the password for your VIBE account.\n\n` +
      `Open this link within ${ttlMinutes} minutes to choose a new password:\n${link}\n\n` +
      `If it wasn't you, ignore this email. Your password stays the same.`,
    html:
      `<p>Someone asked to reset the password for your VIBE account.</p>` +
      `<p><a href="${safe}">Choose a new password</a> (valid for ${ttlMinutes} minutes).</p>` +
      `<p>If it wasn't you, ignore this email. Your password stays the same.</p>`,
  };
}
