import { describe, expect, it } from 'vitest';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { MakeMoveDto } from './make-move.dto';

const check = (plain: object) => validate(plainToInstance(MakeMoveDto, plain));

describe('MakeMoveDto', () => {
  it('звичайний хід без promotion валідний', async () => {
    expect(await check({ from: 'e2', to: 'e4' })).toHaveLength(0);
  });
  it('promotion = q валідний', async () => {
    expect(await check({ from: 'e7', to: 'e8', promotion: 'q' })).toHaveLength(
      0,
    );
  });
  it('відхиляє клітинку поза дошкою', async () => {
    expect((await check({ from: 'i9', to: 'e4' })).length).toBeGreaterThan(0);
  });
  it('відхиляє невалідну фігуру перетворення', async () => {
    expect(
      (await check({ from: 'e7', to: 'e8', promotion: 'k' })).length,
    ).toBeGreaterThan(0);
  });
});
