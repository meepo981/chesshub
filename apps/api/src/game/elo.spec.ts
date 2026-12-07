import { describe, expect, it } from 'vitest';
import { calculateElo } from './elo';

describe('calculateElo', () => {
  it('рівні рейтинги: переможець +16, переможений -16', () => {
    expect(calculateElo(1200, 1200, 'WHITE_WIN')).toEqual({
      whiteNew: 1216,
      blackNew: 1184,
    });
  });

  it('нічия між рівними не змінює рейтинги', () => {
    expect(calculateElo(1500, 1500, 'DRAW')).toEqual({
      whiteNew: 1500,
      blackNew: 1500,
    });
  });

  it('перемога слабшого дає більший приріст, ніж перемога фаворита', () => {
    const upset = calculateElo(1000, 1400, 'WHITE_WIN').whiteNew - 1000;
    const expected = calculateElo(1400, 1000, 'WHITE_WIN').whiteNew - 1400;
    expect(upset).toBeGreaterThan(expected);
  });

  it('рейтинг не опускається нижче 100', () => {
    expect(calculateElo(100, 2000, 'WHITE_WIN').blackNew).toBeGreaterThan(100);
    expect(calculateElo(100, 2000, 'BLACK_WIN').whiteNew).toBe(100);
  });

  it('сума рейтингів зберігається з точністю до округлення', () => {
    const { whiteNew, blackNew } = calculateElo(1337, 1621, 'BLACK_WIN');
    expect(Math.abs(whiteNew + blackNew - (1337 + 1621))).toBeLessThanOrEqual(
      1,
    );
  });
});
