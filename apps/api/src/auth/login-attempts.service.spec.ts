import { LoginAttemptsService } from './login-attempts.service';

describe('LoginAttemptsService', () => {
  let time = 0;
  const make = () => {
    const s = new LoginAttemptsService();
    s.now = () => time;
    return s;
  };

  beforeEach(() => {
    time = 1_000_000;
  });

  it('locks after the maximum number of failures and unlocks when the window ends', () => {
    const s = make();
    for (let i = 0; i < LoginAttemptsService.MAX_FAILURES - 1; i++) s.recordFailure('a@x.test');
    expect(s.isLocked('a@x.test')).toBe(false);
    s.recordFailure('a@x.test');
    expect(s.isLocked('a@x.test')).toBe(true);
    expect(s.isLocked('b@x.test')).toBe(false);
    time += LoginAttemptsService.WINDOW_MS;
    expect(s.isLocked('a@x.test')).toBe(false);
  });

  it('clears the counter after a successful sign-in', () => {
    const s = make();
    for (let i = 0; i < LoginAttemptsService.MAX_FAILURES - 1; i++) s.recordFailure('a@x.test');
    s.recordSuccess('a@x.test');
    s.recordFailure('a@x.test');
    expect(s.isLocked('a@x.test')).toBe(false);
  });
});
