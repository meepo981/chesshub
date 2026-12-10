import { describe, expect, it } from 'vitest';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { LeaderboardQueryDto } from './leaderboard-query.dto';
import { AdminGamesQueryDto } from './admin-games-query.dto';

describe('LeaderboardQueryDto', () => {
  it('приймає та обрізає search', async () => {
    const dto = plainToInstance(LeaderboardQueryDto, { search: '  mag  ' });
    expect(await validate(dto)).toHaveLength(0);
    expect(dto.search).toBe('mag');
  });
  it('відхиляє надто довгий search', async () => {
    const dto = plainToInstance(LeaderboardQueryDto, {
      search: 'a'.repeat(31),
    });
    expect((await validate(dto)).length).toBeGreaterThan(0);
  });
});

describe('AdminGamesQueryDto', () => {
  it('приймає допустимий status', async () => {
    const dto = plainToInstance(AdminGamesQueryDto, { status: 'ACTIVE' });
    expect(await validate(dto)).toHaveLength(0);
  });
  it('відхиляє невідомий status', async () => {
    const dto = plainToInstance(AdminGamesQueryDto, { status: 'HACKED' });
    expect((await validate(dto)).length).toBeGreaterThan(0);
  });
});
