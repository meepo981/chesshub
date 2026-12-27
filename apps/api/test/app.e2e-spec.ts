import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';

/**
 * Наскрізний сценарій: реєстрація -> створення партії -> приєднання
 * суперника -> ходи -> перевірка захисту. Потребує PostgreSQL з
 * застосованими міграціями (DATABASE_URL, JWT_SECRET).
 */
describe('ChessHub e2e', () => {
  let app: INestApplication;
  const suffix = Date.now().toString(36);
  const creds = (name: string) => ({
    email: `${name}_${suffix}@test.com`,
    username: `${name}_${suffix}`,
    password: 'password123',
  });
  const tokens: Record<string, string> = {};
  let gameId: string;

  const http = () => request(app.getHttpServer());
  const auth = (name: string) => ({ Authorization: `Bearer ${tokens[name]}` });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health відповідає 200', async () => {
    await http().get('/health').expect(200);
  });

  it('реєстрація двох гравців повертає JWT', async () => {
    for (const name of ['white', 'black', 'stranger']) {
      const res = await http()
        .post('/auth/register')
        .send(creds(name))
        .expect(201);
      tokens[name] = res.body.accessToken;
      expect(tokens[name]).toBeTruthy();
    }
  });

  it('валідація: невалідний email -> 400', async () => {
    await http()
      .post('/auth/register')
      .send({ email: 'bad', username: 'ab', password: '1' })
      .expect(400);
  });

  it('захищені маршрути без токена -> 401', async () => {
    await http().get('/games/waiting').expect(401);
    await http()
      .post('/games/x/moves')
      .send({ from: 'e2', to: 'e4' })
      .expect(401);
  });

  it('створення партії і приєднання суперника', async () => {
    const created = await http().post('/games').set(auth('white')).expect(201);
    gameId = created.body.id;
    expect(created.body.status).toBe('WAITING');

    const joined = await http()
      .post(`/games/${gameId}/join`)
      .set(auth('black'))
      .expect(201);
    expect(joined.body.status).toBe('ACTIVE');

    // повторне приєднання вже недоступне
    await http().post(`/games/${gameId}/join`).set(auth('white')).expect(409);
  });

  it('чужа партія: перегляд і хід стороннього -> 404 (не розкриваємо існування)', async () => {
    await http().get(`/games/${gameId}`).set(auth('stranger')).expect(404);
    await http()
      .post(`/games/${gameId}/moves`)
      .set(auth('stranger'))
      .send({ from: 'e2', to: 'e4' })
      .expect(404);
  });

  it('хід чорних поза чергою -> 403, легальний хід білих -> 201', async () => {
    await http()
      .post(`/games/${gameId}/moves`)
      .set(auth('black'))
      .send({ from: 'e7', to: 'e5' })
      .expect(403);

    const ok = await http()
      .post(`/games/${gameId}/moves`)
      .set(auth('white'))
      .send({ from: 'e2', to: 'e4' })
      .expect(201);
    expect(ok.body.move.san).toBe('e4');
  });

  it('нелегальний хід та зайві поля -> 400', async () => {
    await http()
      .post(`/games/${gameId}/moves`)
      .set(auth('black'))
      .send({ from: 'e7', to: 'e3' })
      .expect(400);
    await http()
      .post(`/games/${gameId}/moves`)
      .set(auth('black'))
      .send({ from: 'e7', to: 'e5', hack: true })
      .expect(400);
  });

  it('пагінація лідерборду відхиляє limit > 100', async () => {
    await http()
      .get('/users/leaderboard?limit=100000')
      .set(auth('white'))
      .expect(400);
    await http()
      .get('/users/leaderboard?page=1&limit=5')
      .set(auth('white'))
      .expect(200);
  });

  it('лідерборд: пошук, валідація search і сторінки без дублікатів', async () => {
    const none = await http()
      .get('/users/leaderboard?search=zzzz-no-such-user')
      .set(auth('white'))
      .expect(200);
    expect(none.body.total).toBe(0);
    expect(none.body.items).toEqual([]);

    await http()
      .get(`/users/leaderboard?search=${'a'.repeat(31)}`)
      .set(auth('white'))
      .expect(400);

    const p1 = await http()
      .get('/users/leaderboard?page=1&limit=2')
      .set(auth('white'))
      .expect(200);
    const p2 = await http()
      .get('/users/leaderboard?page=2&limit=2')
      .set(auth('white'))
      .expect(200);
    const ids1 = p1.body.items.map((u: { id: string }) => u.id);
    const ids2 = p2.body.items.map((u: { id: string }) => u.id);
    expect(ids1.filter((id: string) => ids2.includes(id))).toEqual([]);
  });

  it('звичайний гравець не має доступу до адмін-маршруту -> 403', async () => {
    await http().get('/users/admin/games').set(auth('white')).expect(403);
  });

  it('здача чорних завершує партію, повторна здача -> 409', async () => {
    const res = await http()
      .post(`/games/${gameId}/resign`)
      .set(auth('black'))
      .expect(201);
    expect(res.body.status).toBe('FINISHED');
    expect(res.body.result).toBe('WHITE_WIN');
    // список ходів має лишатися у відповіді, щоб не зникала нотація
    expect(res.body.moves.map((m: any) => m.san)).toEqual(['e4']);
    await http().post(`/games/${gameId}/resign`).set(auth('black')).expect(409);
  });

  it('сторонній у завершеній партії: здача і хід -> 404 (без витоку існування)', async () => {
    await http()
      .post(`/games/${gameId}/resign`)
      .set(auth('stranger'))
      .expect(404);
    await http()
      .post(`/games/${gameId}/moves`)
      .set(auth('stranger'))
      .send({ from: 'e2', to: 'e4' })
      .expect(404);
  });

  it('хід учасника у завершеній партії -> 409', async () => {
    await http()
      .post(`/games/${gameId}/moves`)
      .set(auth('white'))
      .send({ from: 'd2', to: 'd4' })
      .expect(409);
  });

  it('повторний POST /games ідемпотентний: повертається та сама WAITING-партія', async () => {
    const first = await http().post('/games').set(auth('stranger')).expect(201);
    const second = await http()
      .post('/games')
      .set(auth('stranger'))
      .expect(201);
    expect(second.body.id).toBe(first.body.id);
  });

  it('одночасні POST /games створюють лише одну WAITING-партію', async () => {
    const responses = await Promise.all(
      Array.from({ length: 10 }, () =>
        http().post('/games').set(auth('black')).expect(201),
      ),
    );
    expect(new Set(responses.map((r) => r.body.id)).size).toBe(1);
  });

  it('помилки у форматі problem+json з correlation ID', async () => {
    const res = await http()
      .get('/games/00000000-0000-0000-0000-000000000000')
      .set(auth('stranger'))
      .set('x-correlation-id', 'e2e-correlation-1')
      .expect(404);
    expect(res.headers['content-type']).toContain('application/problem+json');
    expect(res.headers['x-correlation-id']).toBe('e2e-correlation-1');
    expect(res.body).toMatchObject({
      status: 404,
      correlationId: 'e2e-correlation-1',
    });
  });

  it('небезпечний x-correlation-id замінюється на згенерований UUID', async () => {
    const res = await http()
      .get('/health')
      .set('x-correlation-id', 'bad id with spaces')
      .expect(200);
    expect(res.headers['x-correlation-id']).toMatch(/^[0-9a-f-]{36}$/);
  });
});
