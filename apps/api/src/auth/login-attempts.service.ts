import { Injectable } from '@nestjs/common';
import { sha256Hex } from './token.util';

interface Entry {
  failures: number;
  windowStart: number;
}

/**
 * Limits failed sign-ins per account, on top of the per-IP limit, so one account
 * cannot be guessed from many IP addresses (OWASP ASVS 2.2.1).
 *
 * - After MAX_FAILURES wrong passwords in WINDOW_MS the account refuses sign-in
 *   (even with the right password) until the window ends. The lock is short, so an
 *   attacker cannot keep a real user out for long; password reset still works.
 * - A successful sign-in clears the counter.
 * - Kept in memory (one API instance in the MVP, like the per-IP limits). Emails are
 *   stored only as hashes, and the map is bounded.
 */
@Injectable()
export class LoginAttemptsService {
  static readonly MAX_FAILURES = 10;
  static readonly WINDOW_MS = 15 * 60_000;
  private static readonly MAX_ENTRIES = 50_000;

  private readonly entries = new Map<string, Entry>();

  /** Current time; overridden in tests. */
  now(): number {
    return Date.now();
  }

  isLocked(email: string): boolean {
    const entry = this.current(sha256Hex(email));
    return !!entry && entry.failures >= LoginAttemptsService.MAX_FAILURES;
  }

  recordFailure(email: string): void {
    const key = sha256Hex(email);
    const entry = this.current(key) ?? { failures: 0, windowStart: this.now() };
    entry.failures += 1;
    this.entries.delete(key);
    this.entries.set(key, entry);
    if (this.entries.size > LoginAttemptsService.MAX_ENTRIES) this.prune();
  }

  recordSuccess(email: string): void {
    this.entries.delete(sha256Hex(email));
  }

  private current(key: string): Entry | undefined {
    const entry = this.entries.get(key);
    if (entry && this.now() - entry.windowStart >= LoginAttemptsService.WINDOW_MS) {
      this.entries.delete(key);
      return undefined;
    }
    return entry;
  }

  /** Drop expired entries; if still too many, drop the oldest (Map keeps insertion order). */
  private prune(): void {
    for (const key of [...this.entries.keys()]) this.current(key);
    while (this.entries.size > LoginAttemptsService.MAX_ENTRIES) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      this.entries.delete(oldest);
    }
  }
}
