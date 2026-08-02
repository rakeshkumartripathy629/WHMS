import { parseDurationToMs } from '@shared/utils/time';

describe('time utils', () => {
  it.each([
    ['1s', 1000],
    ['5m', 300000],
    ['2h', 7200000],
    ['1d', 86400000],
    ['7d', 604800000]
  ])('parses %s to %d ms', (input, expected) => {
    expect(parseDurationToMs(input)).toBe(expected);
  });

  it('throws on invalid durations', () => {
    expect(() => parseDurationToMs('abc')).toThrow();
    expect(() => parseDurationToMs('10x')).toThrow();
    expect(() => parseDurationToMs('')).toThrow();
  });
});
