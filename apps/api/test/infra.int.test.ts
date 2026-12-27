import bcrypt from 'bcrypt';
import request from 'supertest';
import { afterAll, beforeEach, expect, it } from 'vitest';
import express from 'express';
import { revokeSessions } from '../src/modules/auth';
import { authenticate } from '../src/shared/auth/authenticate';
import { errorHandler } from '../src/shared/http/errorHandler';
import { prisma } from '../src/shared/db/prisma';
import { redis } from '../src/shared/redis/client';
import {
  TEST_PASSWORD,
  createArtisan,
  createProduct,
  createQuoteRequest,
  createShowroom,
  createUser,
  describeDb,
  loginAs,
  resetDb,
  runSeed,
} from './index';

// Minimal app so this suite does not depend on any module's routes.
function authProbeApp() {
  const app = express();
  app.get('/probe', authenticate(), (req, res) => {
    res.json({ id: req.user!.id });
  });
  app.use(errorHandler);
  return app;
}

describeDb('API integration test infrastructure', () => {
  beforeEach(resetDb);
  afterAll(async () => {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  });

  it('connects to the assigned worker schema', async () => {
    const [row] = await prisma.$queryRaw<{ schema: string }[]>`SELECT current_schema() AS schema`;
    expect(row?.schema).toBe(`test_w${process.env.VITEST_POOL_ID ?? 1}`);
  });

  it('creates related fixtures with defaults and overrides', async () => {
    const buyer = await createUser({ displayName: 'Test buyer' });
    expect(await bcrypt.compare(TEST_PASSWORD, buyer.passwordHash)).toBe(true);
    const artisan = await createArtisan();
    expect(artisan.artisanProfile).toMatchObject({
      status: 'APPROVED',
      nationalId: expect.stringMatching(/^\d{12}$/),
    });
    expect(artisan.showroom?.ownerId).toBe(artisan.id);
    const showroom = await createShowroom();
    const product = await createProduct({ showroomId: showroom.id });
    expect(product.showroomId).toBe(showroom.id);
    expect(await prisma.category.findUnique({ where: { id: product.categoryId } })).toBeTruthy();
    const quote = await createQuoteRequest({ buyerId: buyer.id, referenceProductId: product.id });
    expect(quote).toMatchObject({
      buyerId: buyer.id,
      referenceProductId: product.id,
      status: 'DRAFT',
    });
  });

  it('truncates related rows and append-only logs while preserving migrations', async () => {
    const quote = await createQuoteRequest();
    await prisma.statusHistory.create({
      data: {
        quoteRequestId: quote.id,
        entityType: 'QUOTE_REQUEST',
        entityId: quote.id,
        toStatus: 'DRAFT',
        transitionCode: 'ST-01',
      },
    });
    await prisma.auditLog.create({
      data: {
        actorId: quote.buyerId,
        action: 'ACCOUNT_LOCK',
        targetType: 'USER',
        targetId: quote.buyerId,
        targetLabel: 'Test user',
      },
    });
    await resetDb();
    expect(
      await Promise.all([
        prisma.user.count(),
        prisma.quoteRequest.count(),
        prisma.statusHistory.count(),
        prisma.auditLog.count(),
      ]),
    ).toEqual([0, 0, 0, 0]);
    const migrations = await prisma.$queryRaw`SELECT id FROM "_prisma_migrations"`;
    expect(migrations).not.toHaveLength(0);
  });

  it.each(['BUYER', 'ARTISAN', 'ARTISAN_UNAPPROVED', 'ADMIN'] as const)(
    'authenticates %s through the real middleware',
    async (role) => {
      const { auth, user, sessionId } = await loginAs(role);
      expect(user.role).toBe(role === 'ARTISAN_UNAPPROVED' ? 'ARTISAN' : role);
      if (user.role === 'ARTISAN') {
        const profile = await prisma.artisanProfile.findUniqueOrThrow({
          where: { userId: user.id },
        });
        expect(profile.status).toBe(role === 'ARTISAN' ? 'APPROVED' : 'PENDING');
        expect(await prisma.showroom.count({ where: { ownerId: user.id } })).toBe(
          role === 'ARTISAN' ? 1 : 0,
        );
      }
      const app = authProbeApp();
      await auth(request(app).get('/probe')).expect(200);
      // Revoke as the app does (row + Redis cache); deleting only the row is masked by the cache.
      await revokeSessions(user.id);
      expect(await prisma.session.count({ where: { id: sessionId } })).toBe(0);
      await auth(request(app).get('/probe')).expect(401);
    },
  );

  it('keeps the same reference rows across seed runs', async () => {
    const references = () =>
      Promise.all([
        prisma.category.findMany({ select: { id: true }, orderBy: { id: 'asc' } }),
        prisma.processStage.findMany({ select: { id: true }, orderBy: { id: 'asc' } }),
      ]);
    await runSeed();
    const [categories, stages] = await references();
    expect(categories).toHaveLength(6);
    expect(stages).toHaveLength(9);
    await runSeed();
    expect(await references()).toEqual([categories, stages]);
  });
});
