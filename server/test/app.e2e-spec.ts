import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { PrismaService } from './../prisma/prisma.service';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';

// Runs against the database in DATABASE_URL and removes the leads it creates.
describe('API (e2e)', () => {
  let app: INestApplication<App>;
  let leadId: string | undefined;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    if (leadId) {
      await request(app.getHttpServer()).delete(`/leads/${leadId}`);
    }
    await app.close();
  });

  it('reports health', () =>
    request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ status: 'ok' }));

  it('runs a lead through the whole workflow', async () => {
    const http = () => request(app.getHttpServer());

    const created = await http()
      .post('/leads')
      .send({ name: 'E2E Lead', email: 'e2e@example.com', phone: '123' })
      .expect(201);
    leadId = created.body.id;
    expect(created.body).toMatchObject({ score: 40, classification: 'COLD' });

    const check = (body: object) =>
      http().post('/leads/check-duplicate').send(body);
    await check({ email: 'e2e@example.com' }).expect(400);
    const found = await check({
      name: 'Other',
      email: 'E2E@example.com',
    }).expect(200);
    expect(found.body).toMatchObject({
      duplicate: { match: 'email', lead: { id: leadId, name: 'E2E Lead' } },
    });
    await check({
      name: 'E2E Lead',
      email: `${leadId}@example.com`,
      excludeId: leadId,
    })
      .expect(200)
      .expect({ duplicate: null });
    const self = await check({
      name: 'E2E Lead',
      email: 'e2e@example.com',
      excludeId: leadId,
    }).expect(200);
    expect(self.body.duplicate?.lead.id).not.toBe(leadId);
    await check({ name: 'Other', email: `${leadId}@example.com` })
      .expect(200)
      .expect({ duplicate: null });

    await http().patch(`/leads/${leadId}`).send({ name: null }).expect(400);
    const updated = await http()
      .patch(`/leads/${leadId}`)
      .send({ company: 'Acme', opportunityValue: 9000 })
      .expect(200);
    expect(updated.body).toMatchObject({ score: 80, classification: 'HOT' });

    await http().post('/notes').send({ leadId }).expect(400);
    await http()
      .post('/notes')
      .send({ leadId, outcome: 'UNKNOWN' })
      .expect(400);
    const missed = await http()
      .post('/notes')
      .send({ leadId, outcome: 'NO_ANSWER' })
      .expect(201);
    expect(missed.body).toMatchObject({
      content: '',
      outcome: 'NO_ANSWER',
      lead: { score: 80, lastContactAt: null },
    });

    await http().post('/notes').send({ leadId, content: 'First' }).expect(201);
    const noted = await http()
      .post('/notes')
      .send({ leadId, content: 'Second' })
      .expect(201);
    expect(noted.body.lead.score).toBe(100);
    expect(
      noted.body.lead.notes.map((n: { content: string }) => n.content),
    ).toEqual(['Second', 'First', '']);

    const followUpAt = new Date(Date.now() + 86_400_000).toISOString();
    const url = `/leads/${leadId}/follow-up`;
    await http().patch(url).send({}).expect(400);
    await http().patch(url).send({ followUpAt: 'soon' }).expect(400);
    await http()
      .patch(url)
      .send({ followUpAt: '2020-01-01T00:00:00Z' })
      .expect(400);
    const scheduled = await http().patch(url).send({ followUpAt }).expect(200);
    expect(scheduled.body.followUpAt).toBe(followUpAt);

    const won = await http()
      .patch(`/leads/${leadId}/status`)
      .send({ status: 'WON' })
      .expect(200);
    expect(won.body).toMatchObject({
      followUpAt: null,
      recommendedAction: 'No action needed',
    });
    await http().patch(url).send({ followUpAt }).expect(400);

    await http().delete(`/leads/${leadId}`).expect(200);
    await http().get(`/leads/${leadId}`).expect(404);
    leadId = undefined;
  });

  it('imports leads and skips the same rows the second time', async () => {
    const http = () => request(app.getHttpServer());
    const tag = `import-${Date.now()}`;
    // Long enough to exceed the default 100 KB body limit.
    const leads = Array.from({ length: 1000 }, (_, i) => ({
      name: `${tag} ${i}`,
      company: 'Import test company '.repeat(5),
      email: `${tag}-${i}@example.com`,
    }));

    try {
      const first = await http().post('/leads/import').send({ leads });
      expect(first.status).toBe(201);
      expect(first.body).toEqual({ created: 1000, skipped: [] });

      const second = await http().post('/leads/import').send({ leads });
      expect(second.body.created).toBe(0);
      expect(second.body.skipped).toHaveLength(1000);

      await http().post('/leads/import').send({ leads: [] }).expect(400);
      await http()
        .post('/leads/import')
        .send({ leads: [...leads, leads[0]] })
        .expect(400);
    } finally {
      await app
        .get(PrismaService)
        .lead.deleteMany({ where: { name: { startsWith: tag } } });
    }
  });
});
