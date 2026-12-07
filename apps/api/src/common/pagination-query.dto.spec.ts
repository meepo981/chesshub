import { describe, expect, it } from 'vitest';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PaginationQueryDto } from './pagination-query.dto';

const check = (plain: object) =>
  validate(plainToInstance(PaginationQueryDto, plain));

describe('PaginationQueryDto', () => {
  it('значення за замовчуванням коректні', async () => {
    expect(await check({})).toHaveLength(0);
  });
  it('відхиляє page < 1', async () => {
    expect((await check({ page: '-5' })).length).toBeGreaterThan(0);
  });
  it('відхиляє limit > 100', async () => {
    expect((await check({ limit: '100000' })).length).toBeGreaterThan(0);
  });
  it('приймає рядкові числа з query', async () => {
    expect(await check({ page: '2', limit: '10' })).toHaveLength(0);
  });
});
