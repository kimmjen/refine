import { describe, it, expect } from 'vitest';
import pkg from '../package.json';
import { APP_VERSION } from '@/lib/constants';

describe('app version', () => {
  it('matches package.json (also the Toss .ait version)', () => {
    expect(APP_VERSION).toBe(pkg.version);
  });
});
