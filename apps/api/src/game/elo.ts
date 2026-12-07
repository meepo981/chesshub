export type GameOutcome = 'WHITE_WIN' | 'BLACK_WIN' | 'DRAW';

export const ELO_K_FACTOR = 32;
export const MIN_RATING = 100;

/** Стандартна формула Ело: нові рейтинги білих і чорних за результатом партії. */
export function calculateElo(
  whiteRating: number,
  blackRating: number,
  result: GameOutcome,
): { whiteNew: number; blackNew: number } {
  const expectedWhite =
    1 / (1 + Math.pow(10, (blackRating - whiteRating) / 400));
  const expectedBlack = 1 - expectedWhite;

  const actualWhite = result === 'WHITE_WIN' ? 1 : result === 'DRAW' ? 0.5 : 0;
  const actualBlack = 1 - actualWhite;

  return {
    whiteNew: Math.max(
      MIN_RATING,
      Math.round(whiteRating + ELO_K_FACTOR * (actualWhite - expectedWhite)),
    ),
    blackNew: Math.max(
      MIN_RATING,
      Math.round(blackRating + ELO_K_FACTOR * (actualBlack - expectedBlack)),
    ),
  };
}
