import { describe, expect, it } from 'vitest';
import { nativeBackIntent } from './nativeBack';

describe('nativeBackIntent', () => {
  it('exits from the app home even if it has browser history', () => {
    expect(nativeBackIntent('/', { idx: 2 })).toBe('exit');
  });

  it('goes back when a previous in-app route exists', () => {
    expect(nativeBackIntent('/m/leads', { idx: 1 })).toBe('back');
  });

  it('falls back to the app home when a deep route has no previous route', () => {
    expect(nativeBackIntent('/m/leads', { idx: 0 })).toBe('home');
    expect(nativeBackIntent('/m/leads', null)).toBe('home');
  });
});
