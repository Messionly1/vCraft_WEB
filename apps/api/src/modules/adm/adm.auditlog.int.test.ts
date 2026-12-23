import { randomInt, randomUUID } from 'node:crypto';
import { AuditAction, type AuditTargetType } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import {
  TEST_PASSWORD,
  createArtisan,
  createQuoteRequest,
  createUser,
  describeDb,
  loginAs,
} from '../../../test';
import { createApp } from '../../app';
import { prisma } from '../../shared/db/prisma';
import { connectRedis, redis } from '../../shared/redis/client';

const app = createApp();
const adminPath = '/api/v1/admin';
const newsPath = adminPath + '/news';
const reason = 'Workshop registration requires further verification.';
type Actor = Awaited<ReturnType<typeof loginAs>>;
type Scenario = {
  actorId: string;
  targetType: AuditTargetType;
  targetLabel: string;
  success: request.Test;
  failure: request.Test;
  error: string;
};

async function prepare(action: AuditAction): Promise<Scenario> {
  const { user, auth } = await loginAs('ADMIN');
  const actorId = user.id;
  switch (action) {
    case 'PROFILE_APPROVE':
    case 'PROFILE_REJECT': {
      const owner = await createArtisan({
        profileStatus: 'PENDING',
        displayName: 'Workshop owner',
      });
      const profile = owner.artisanProfile!;
      const { ownerName, nationalId, phone, workshopAddress } = profile;
      await prisma.artisanProfileSubmission.create({
        data: {
          profileId: profile.id,
          submissionNo: 1,
          ownerName,
          nationalId,
          phone,
          workshopAddress,
        },
      });
      const operation = action === 'PROFILE_APPROVE' ? 'approve' : 'reject';
      const decide = () =>
        auth(
          request(app).post(adminPath + '/artisan-profiles/' + profile.id + '/' + operation),
        ).send({ reason });
      return {
        actorId,
        targetType: 'ARTISAN_PROFILE',
        targetLabel: ownerName,
        success: decide().expect(200),
        failure: decide().expect(409),
        error: 'ERR-ADM-07',
      };
    }
    case 'ACCOUNT_LOCK':
    case 'ACCOUNT_UNLOCK': {
      const lock = action === 'ACCOUNT_LOCK';
      const buyer = await createUser({
        email: (lock ? 'lock' : 'unlock') + '@example.test',
        status: lock ? 'ACTIVE' : 'LOCKED',
      });
      const path = adminPath + '/users/' + buyer.id + (lock ? '/lock' : '/unlock');
      const change = () => auth(request(app).post(path)).send({ reason });
      return {
        actorId,
        targetType: 'USER',
        targetLabel: buyer.email,
        success: change().expect(200),
        failure: change().expect(409),
        error: 'ERR-ADM-09',
      };
    }
    case 'ARTISAN_CREATE': {
      const image = await prisma.mediaAsset.create({
        data: {
          uploaderId: actorId,
          context: 'PROFILE',
          visibility: 'PRIVATE',
          sizeBytes: 100,
          originalName: 'workshop.webp',
          mimeType: 'image/webp',
          storageKey: randomUUID(),
        },
      });
      const email = 'new-workshop@example.test';
      const input = {
        email,
        nationalId: String(randomInt(1e11, 1e12)),
        ownerName: 'Workshop owner',
        phone: '0912345678',
        workshopAddress: '12 Workshop Road',
        workshopImages: [{ mediaId: image.id }],
      };
      const create = () => auth(request(app).post(adminPath + '/artisans')).send(input);
      return {
        actorId,
        targetType: 'USER',
        targetLabel: email,
        success: create().expect(201),
        failure: create().expect(409),
        error: 'ERR-AUTH-04',
      };
    }
    case 'ARTISAN_INITIAL_PASSWORD_CHANGE': {
      const owner = await loginAs('ARTISAN', {
        email: 'initial-password@example.test',
        mustChangePassword: true,
      });
      const change = () =>
        owner
          .auth(request(app).post('/api/v1/auth/change-password'))
          .send({ currentPassword: TEST_PASSWORD, newPassword: 'ChangedPassword42' });
      return {
        actorId: owner.user.id,
        targetType: 'USER',
        targetLabel: owner.user.email,
        success: change().expect(204),
        failure: change().expect(400),
        error: 'ERR-AUTH-09',
      };
    }
    case 'RFQ_CANCEL_VIOLATION':
    case 'RFQ_VIEW_CLOSED_BIDS':
    case 'RFQ_VIEW_CONVERSATION':
      return prepareRfq(action, { auth, actorId });
    case 'NEWS_CREATE':
    case 'NEWS_UPDATE':
    case 'NEWS_DELETE':
    case 'NEWS_PIN':
    case 'NEWS_UNPIN':
      return prepareNews(action, { auth, actorId });
  }
  // Adding an enum member requires an operation fixture.
  throw new Error('Missing audit scenario for ' + (action satisfies never));
}

type Admin = { auth: Actor['auth']; actorId: string };
async function prepareRfq(
  action: 'RFQ_CANCEL_VIOLATION' | 'RFQ_VIEW_CLOSED_BIDS' | 'RFQ_VIEW_CONVERSATION',
  { auth, actorId }: Admin,
): Promise<Scenario> {
  const bidDeadline = new Date(Date.now() + 5 * 86400000);
  const deliveryDeadline = new Date(Date.now() + 12 * 86400000);
  const sent = (title: string) =>
    createQuoteRequest({
      status: 'SENT',
      title,
      quantity: 100,
      postedAt: new Date(),
      bidClosesAt: bidDeadline,
      bidDeadline,
      deliveryDeadline,
    });
  const open = await sent('Open wholesale request');
  const requests = adminPath + '/quote-requests/';
  if (action === 'RFQ_CANCEL_VIOLATION') {
    const cancel = (value: string) =>
      auth(request(app).post(requests + open.id + '/cancel')).send({ reason: value });
    return {
      actorId,
      targetType: 'QUOTE_REQUEST',
      targetLabel: open.title,
      success: cancel(reason).expect(200),
      failure: cancel('bad').expect(400),
      error: 'ERR-RFQ-14',
    };
  }
  const closed = await sent('Closed wholesale request');
  const close = () =>
    auth(request(app).post(requests + closed.id + '/cancel'))
      .send({ reason })
      .expect(200);
  if (action === 'RFQ_VIEW_CLOSED_BIDS') {
    await close();
    const bids = (id: string) => auth(request(app).get(requests + id + '/bids'));
    return {
      actorId,
      targetType: 'QUOTE_REQUEST',
      targetLabel: closed.title,
      success: bids(closed.id).expect(200),
      failure: bids(open.id).expect(403),
      error: 'ERR-RFQ-24',
    };
  }
  const artisan = await loginAs('ARTISAN');
  const bid = (id: string) =>
    artisan
      .auth(request(app).post('/api/v1/quote-requests/' + id + '/bids'))
      .send({
        unitPrice: 15000,
        quantity: 100,
        completionDate: deliveryDeadline.toISOString().slice(0, 10),
      })
      .expect(201);
  const closedBid = await bid(closed.id);
  const openBid = await bid(open.id);
  await close();
  const messages = (id: string) => auth(request(app).get(adminPath + '/bids/' + id + '/messages'));
  return {
    actorId,
    targetType: 'BID',
    targetLabel: closed.title,
    success: messages(closedBid.body.id).expect(200),
    failure: messages(openBid.body.id).expect(403),
    error: 'ERR-RFQ-24',
  };
}

async function prepareNews(
  action: 'NEWS_CREATE' | 'NEWS_UPDATE' | 'NEWS_DELETE' | 'NEWS_PIN' | 'NEWS_UNPIN',
  { auth, actorId }: Admin,
): Promise<Scenario> {
  const draft = { title: 'Community workshop announcement', status: 'DRAFT' } as const;
  const target = { actorId, targetType: 'NEWS', targetLabel: draft.title } as const;
  if (action === 'NEWS_CREATE') {
    return {
      ...target,
      success: auth(request(app).post(newsPath)).send(draft).expect(201),
      failure: auth(request(app).post(newsPath))
        .send({ ...draft, title: '' })
        .expect(400),
      error: 'ERR-NEWS-01',
    };
  }
  const article = await prisma.news.create({
    data: {
      ...draft,
      status: 'PUBLISHED',
      authorId: actorId,
      type: 'EVENT',
      content: 'An announcement for workshop owners.',
      publishedAt: new Date(),
      isPinned: action === 'NEWS_UNPIN',
    },
  });
  const path = newsPath + '/' + article.id;
  if (action === 'NEWS_UPDATE') {
    const title = 'Updated community workshop announcement';
    const update = () =>
      auth(request(app).patch(path)).send({ ...draft, title, version: article.version });
    return {
      ...target,
      targetLabel: title,
      success: update().expect(200),
      failure: update().expect(409),
      error: 'ERR-SYS-04',
    };
  }
  if (action === 'NEWS_DELETE') {
    return {
      ...target,
      success: auth(request(app).delete(path)).expect(204),
      failure: auth(request(app).delete(path)).expect(404),
      error: 'ERR-NEWS-04',
    };
  }
  const unpublished = await prisma.news.create({ data: { ...draft, authorId: actorId } });
  const pin = (id: string) =>
    auth(request(app).put(newsPath + '/' + id + '/pin')).send({ isPinned: action === 'NEWS_PIN' });
  return {
    ...target,
    success: pin(article.id).expect(200),
    failure: pin(unpublished.id).expect(409),
    error: 'ERR-NEWS-05',
  };
}

describeDb('Audit log cardinality and attribution (P12, P13, P14, P31)', () => {
  beforeAll(connectRedis);
  afterAll(async () => {
    redis.disconnect();
    await prisma.$disconnect();
  });

  it.each(Object.values(AuditAction))(
    '%s writes one row on success and zero on failure',
    async (action) => {
      const scenario = await prepare(action);
      const before = await prisma.auditLog.findMany({ select: { id: true } });
      const newRows = () =>
        prisma.auditLog.findMany({ where: { id: { notIn: before.map((row) => row.id) } } });
      const success = await scenario.success;
      if (
        action === 'ARTISAN_CREATE' ||
        action === 'PROFILE_APPROVE' ||
        action === 'PROFILE_REJECT'
      ) {
        const json = JSON.stringify(success.body);
        expect(json).not.toMatch(/"(?:nationalId|adminNationalId|activeNationalId)"\s*:/);
        const uuids = /\b[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}\b/gi;
        expect(json.replace(uuids, 'uuid')).not.toMatch(/\b\d{12}\b/);
      }
      const rows = await newRows();
      expect(rows).toEqual([
        expect.objectContaining({
          action,
          actorId: scenario.actorId,
          targetType: scenario.targetType,
          targetLabel: scenario.targetLabel,
        }),
      ]);
      expect(rows[0]!.targetLabel).not.toMatch(/\b\d{12}\b/);
      const failure = await scenario.failure;
      expect(failure.body.code).toBe(scenario.error);
      expect(await newRows()).toEqual(rows);
    },
  );
});
