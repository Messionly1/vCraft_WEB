import type { Prisma, PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { transition, type TransitionCode, type TransitionInput } from '../../src/modules/rfq/rfq.state';
import { fixtureId } from './seed.data';
import { CATEGORIES, STAGES } from './prod.seed';
import { DEMO_PASSWORD } from './show.seed';

type Tx = Prisma.TransactionClient;
type RequestState = 'DRAFT' | 'SENT' | 'BIDDING' | 'ACCEPTED' | 'IN_PRODUCTION' | 'DELIVERED' | 'CANCELLED' | 'EXPIRED';

type RequestFixture = {
  key: string;
  status: RequestState;
  bidCount: number;
  allotmentCount: number;
  cancelledBy?: 'BUYER' | 'ADMIN';
};

const REQUESTS: RequestFixture[] = [
  { key: 'draft-1', status: 'DRAFT', bidCount: 0, allotmentCount: 0 },
  { key: 'draft-2', status: 'DRAFT', bidCount: 0, allotmentCount: 0 },
  { key: 'sent-1', status: 'SENT', bidCount: 0, allotmentCount: 0 },
  { key: 'sent-2', status: 'SENT', bidCount: 0, allotmentCount: 0 },
  { key: 'sent-3', status: 'SENT', bidCount: 0, allotmentCount: 0 },
  { key: 'sent-4', status: 'SENT', bidCount: 0, allotmentCount: 0 },
  { key: 'k3-5000', status: 'BIDDING', bidCount: 3, allotmentCount: 0 },
  { key: 'bidding-2', status: 'BIDDING', bidCount: 5, allotmentCount: 0 },
  { key: 'bidding-3', status: 'BIDDING', bidCount: 5, allotmentCount: 0 },
  { key: 'bidding-4', status: 'BIDDING', bidCount: 5, allotmentCount: 0 },
  { key: 'bidding-5', status: 'BIDDING', bidCount: 5, allotmentCount: 0 },
  { key: 'accepted-1', status: 'ACCEPTED', bidCount: 2, allotmentCount: 1 },
  { key: 'accepted-2', status: 'ACCEPTED', bidCount: 2, allotmentCount: 1 },
  { key: 'production-1', status: 'IN_PRODUCTION', bidCount: 2, allotmentCount: 2 },
  { key: 'production-2', status: 'IN_PRODUCTION', bidCount: 2, allotmentCount: 2 },
  { key: 'production-3', status: 'IN_PRODUCTION', bidCount: 2, allotmentCount: 2 },
  { key: 'delivered-1', status: 'DELIVERED', bidCount: 2, allotmentCount: 2 },
  { key: 'delivered-2', status: 'DELIVERED', bidCount: 2, allotmentCount: 2 },
  { key: 'cancelled-buyer', status: 'CANCELLED', bidCount: 2, allotmentCount: 0, cancelledBy: 'BUYER' },
  { key: 'cancelled-admin', status: 'CANCELLED', bidCount: 2, allotmentCount: 0, cancelledBy: 'ADMIN' },
  { key: 'expired-sent', status: 'EXPIRED', bidCount: 1, allotmentCount: 0 },
  { key: 'expired-bidding', status: 'EXPIRED', bidCount: 1, allotmentCount: 0 },
];

const EXPECTED_BIDS = REQUESTS.reduce((total, request) => total + request.bidCount, 0);
const EXPECTED_ALLOTMENTS = REQUESTS.reduce((total, request) => total + request.allotmentCount, 0);
const EXPECTED_VERSIONS = 70;
const K3_QUANTITY = 5_000;
const K3_BID_QUANTITIES = [3_000, 2_000, 1_000] as const;
const buyerId = fixtureId('rfq:buyer:task-rfq-12');
const requestId = (key: string) => fixtureId(`rfq:request:${key}`);
const bidId = (key: string, index: number) => fixtureId(`rfq:bid:${key}:${index}`);
const allotmentId = (key: string, index: number) => fixtureId(`rfq:allotment:${key}:${index}`);

function requestTitle(key: string): string {
  if (key === 'k3-5000') return 'Đặt 5.000 quạt giấy Chàng Sơn cho hội nghị';
  return `Yêu cầu đặt quạt giấy số ${key}`;
}

async function recordTransition(
  tx: Tx,
  code: TransitionCode,
  entityType: 'QUOTE_REQUEST' | 'BID' | 'ALLOTMENT',
  entityId: string,
  quoteRequestId: string,
  actorId?: string,
  bidVersionNo?: number,
): Promise<void> {
  const input = { code, entityType, entityId, quoteRequestId, ...(actorId ? { actorId } : {}) };
  await transition(tx, (bidVersionNo === undefined ? input : { ...input, bidVersionNo }) as TransitionInput);
}

async function createRequest(tx: Tx, fixture: RequestFixture, buyer: string, artisanIds: string[], lockedArtisanId: string, categoryId: string, stageIds: string[], now: Date): Promise<void> {
  const id = requestId(fixture.key);
  const deadline = new Date(now.getTime() + (fixture.status === 'EXPIRED' || fixture.key === 'sent-4' ? -86_400_000 : 14 * 86_400_000));
  const isDraft = fixture.status === 'DRAFT';
  const isK3 = fixture.key === 'k3-5000';
  const quantity = isK3 ? K3_QUANTITY : fixture.key.startsWith('accepted') || fixture.key.startsWith('production') || fixture.key.startsWith('delivered') ? 1_000 : 250;
  await tx.quoteRequest.create({
    data: {
      id,
      buyerId: buyer,
      title: requestTitle(fixture.key),
      categoryId,
      quantity,
      description: isK3 ? 'Chia đơn cho nhiều xưởng; ưu tiên giao đồng bộ theo lịch hội nghị.' : `Đơn hàng sỉ phục vụ kịch bản ${fixture.key}.`,
      budget: BigInt(quantity * 120_000),
      bidDeadline: deadline,
      bidClosesAt: new Date(deadline.getTime() + 86_400_000),
      deliveryDeadline: new Date(deadline.getTime() + 30 * 86_400_000),
      postedAt: isDraft ? null : now,
      acceptedAt: ['ACCEPTED', 'IN_PRODUCTION', 'DELIVERED'].includes(fixture.status) ? now : null,
      cancelledBy: fixture.cancelledBy,
      cancelReason: fixture.cancelledBy === 'ADMIN' ? 'Dữ liệu minh họa K6.' : null,
      expiredAt: fixture.status === 'EXPIRED' ? now : null,
      bidCount: fixture.bidCount,
      allotmentCount: fixture.allotmentCount,
      stages: { connect: stageIds.map((stageId) => ({ id: stageId })) },
    },
  });
  await recordTransition(tx, 'ST-01', 'QUOTE_REQUEST', id, id, buyer);
  if (fixture.status !== 'DRAFT') {
    await recordTransition(tx, 'ST-02', 'QUOTE_REQUEST', id, id, buyer);
  }

  const quantities = isK3 ? [...K3_BID_QUANTITIES] : Array.from({ length: fixture.bidCount }, () => Math.ceil(quantity / fixture.bidCount));
  const firstBidOrdinal = REQUESTS.slice(0, REQUESTS.indexOf(fixture)).reduce((total, item) => total + item.bidCount, 0);
  const submittedBids: Array<{ id: string; artisanId: string; versionNo: number; quantity: number }> = [];
  for (let index = 0; index < fixture.bidCount; index += 1) {
    const lockedScenario = ['bidding-2', 'bidding-3', 'production-3'].includes(fixture.key);
    const artisanId = lockedScenario && index === 0
      ? lockedArtisanId
      : lockedScenario
        ? artisanIds[(index + REQUESTS.indexOf(fixture)) % artisanIds.length]!
        : [...artisanIds, lockedArtisanId][(index + REQUESTS.indexOf(fixture)) % (artisanIds.length + 1)]!;
    const idBid = bidId(fixture.key, index + 1);
    const bidOrdinal = firstBidOrdinal + index;
    const versionCount = bidOrdinal === 0 ? 3 : bidOrdinal < 26 ? 2 : 1;
    await tx.bid.create({
      data: {
        id: idBid,
        quoteRequestId: id,
        artisanId,
        status: 'SUBMITTED',
        currentVersion: 1,
        versions: {
          create: {
            versionNo: 1,
            unitPrice: 45_000 + index * 1_000,
            quantity: quantities[index]!,
            completionDate: new Date(deadline.getTime() + 15 * 86_400_000),
            note: `Báo giá ${index + 1} cho ${fixture.key}.`,
          },
        },
      },
    });
    await recordTransition(tx, 'ST-12', 'BID', idBid, id, artisanId);
    for (let versionNo = 2; versionNo <= versionCount; versionNo += 1) {
      await tx.bidVersion.create({
        data: {
          bidId: idBid,
          versionNo,
          unitPrice: 44_000 + index * 1_000,
          quantity: quantities[index]!,
          completionDate: new Date(deadline.getTime() + 16 * 86_400_000),
          note: `Phiên bản cập nhật của báo giá ${index + 1}.`,
        },
      });
      await tx.bid.update({ where: { id: idBid }, data: { currentVersion: versionNo } });
      await recordTransition(tx, 'ST-13', 'BID', idBid, id, artisanId, versionNo);
    }
    submittedBids.push({ id: idBid, artisanId, versionNo: versionCount, quantity: quantities[index]! });
  }

  if (fixture.bidCount > 0) {
    await tx.quoteRequest.update({ where: { id }, data: { status: 'SENT' } });
    await recordTransition(tx, 'ST-03', 'QUOTE_REQUEST', id, id);
    await tx.quoteRequest.update({ where: { id }, data: { status: 'BIDDING' } });
  }

  if (fixture.key === 'bidding-2' || fixture.key === 'bidding-3') {
    const withdrawn = submittedBids[0]!;
    await recordTransition(tx, 'ST-14', 'BID', withdrawn.id, id, withdrawn.artisanId);
    await tx.bid.update({ where: { id: withdrawn.id }, data: { status: 'WITHDRAWN' } });
    await tx.quoteRequest.update({ where: { id }, data: { bidCount: { decrement: 1 } } });
  }

  if (fixture.status === 'CANCELLED') {
    await recordTransition(tx, fixture.cancelledBy === 'ADMIN' ? 'ST-06' : 'ST-05', 'QUOTE_REQUEST', id, id, buyer);
    await tx.quoteRequest.update({ where: { id }, data: { status: 'CANCELLED' } });
    for (const bid of submittedBids) {
      await recordTransition(tx, 'ST-18', 'BID', bid.id, id);
      await tx.bid.update({ where: { id: bid.id }, data: { status: 'VOID' } });
    }
    return;
  }
  if (fixture.status === 'EXPIRED') {
    await recordTransition(tx, fixture.key === 'expired-sent' ? 'ST-07' : 'ST-08', 'QUOTE_REQUEST', id, id);
    await tx.quoteRequest.update({ where: { id }, data: { status: 'EXPIRED' } });
    return;
  }
  if (!['ACCEPTED', 'IN_PRODUCTION', 'DELIVERED'].includes(fixture.status)) return;

  const acceptedAt = now;
  await recordTransition(tx, 'ST-09', 'QUOTE_REQUEST', id, id, buyer);
  await tx.quoteRequest.update({ where: { id }, data: { status: 'ACCEPTED', acceptedAt } });
  const allotments: Array<{ id: string; artisanId: string }> = [];
  for (const [index, bid] of submittedBids.entries()) {
    const accepted = index < fixture.allotmentCount;
    await recordTransition(tx, accepted ? 'ST-16' : 'ST-17', 'BID', bid.id, id, buyer);
    await tx.bid.update({ where: { id: bid.id }, data: { status: accepted ? 'ACCEPTED' : 'REJECTED', ...(accepted ? { acceptedVersion: bid.versionNo } : {}) } });
    if (!accepted) continue;
    const allotment = await tx.allotment.create({
      data: {
        id: allotmentId(fixture.key, index + 1),
        quoteRequestId: id,
        bidId: bid.id,
        artisanId: bid.artisanId,
        bidVersionNo: bid.versionNo,
        quantity: bid.quantity,
        unitPrice: bid.versionNo === 2 ? 44_000 + index * 1_000 : 45_000 + index * 1_000,
        committedDate: new Date(deadline.getTime() + 16 * 86_400_000),
      },
    });
    await recordTransition(tx, 'ST-19', 'ALLOTMENT', allotment.id, id);
    allotments.push({ id: allotment.id, artisanId: bid.artisanId });
  }
  if (fixture.status === 'ACCEPTED') return;

  await recordTransition(tx, 'ST-10', 'QUOTE_REQUEST', id, id);
  await tx.quoteRequest.update({ where: { id }, data: { status: 'IN_PRODUCTION' } });
  for (const [index, allotment] of allotments.entries()) {
    await recordTransition(tx, 'ST-20', 'ALLOTMENT', allotment.id, id, allotment.artisanId);
    const percent = fixture.status === 'DELIVERED' ? 100 : fixture.key === 'production-3' && index === 0 ? 100 : 60 + index * 10;
    await tx.allotment.update({ where: { id: allotment.id }, data: { status: 'IN_PRODUCTION', startedAt: now, progressPercent: percent } });
    await tx.allotmentProgress.create({ data: { allotmentId: allotment.id, percent, note: `Tiến độ ${fixture.key}.` } });
  }
  if (fixture.status === 'IN_PRODUCTION' && fixture.key === 'production-3') {
    const first = allotments[0]!;
    await recordTransition(tx, 'ST-21', 'ALLOTMENT', first.id, id, first.artisanId);
    await tx.allotment.update({ where: { id: first.id }, data: { status: 'HANDED_OVER', handedOverAt: now, handoverNote: 'Bàn giao một phần theo K3.' } });
    await tx.allotmentProgress.create({ data: { allotmentId: first.id, percent: 100, note: 'Đã bàn giao.' } });
  }
  if (fixture.status === 'DELIVERED') {
    for (const allotment of allotments) {
      await recordTransition(tx, 'ST-21', 'ALLOTMENT', allotment.id, id, allotment.artisanId);
      await tx.allotment.update({ where: { id: allotment.id }, data: { status: 'HANDED_OVER', handedOverAt: now, handoverNote: 'Đã giao đủ.' } });
      await recordTransition(tx, 'ST-22', 'ALLOTMENT', allotment.id, id, buyer);
      await tx.allotment.update({ where: { id: allotment.id }, data: { status: 'DELIVERED', deliveredAt: now } });
    }
    await recordTransition(tx, 'ST-11', 'QUOTE_REQUEST', id, id);
    await tx.quoteRequest.update({ where: { id }, data: { status: 'DELIVERED' } });
  }
}

export async function seed(prisma: PrismaClient): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(3306, 12)`;
    const ids = REQUESTS.map(({ key }) => requestId(key));
    const existing = await tx.quoteRequest.count({ where: { id: { in: ids } } });
    if (existing === ids.length) {
      const [bids, versions, allotments] = await Promise.all([
        tx.bid.count({ where: { quoteRequestId: { in: ids } } }),
        tx.bidVersion.count({ where: { bid: { quoteRequestId: { in: ids } } } }),
        tx.allotment.count({ where: { quoteRequestId: { in: ids } } }),
      ]);
      if (bids === EXPECTED_BIDS && versions === EXPECTED_VERSIONS && allotments === EXPECTED_ALLOTMENTS) return;
      throw new Error('RFQ-12 seed fixtures are incomplete; refusing to create duplicates.');
    }
    if (existing > 0) throw new Error('RFQ-12 seed fixtures are partially present; refusing to create duplicates.');

    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
    const buyer = await tx.user.upsert({
      where: { id: buyerId },
      update: {},
      create: {
        id: buyerId,
        email: 'buyer.rfq12@vcraft.local',
        displayName: 'Buyer minh họa RFQ',
        role: 'BUYER',
        passwordHash,
      },
    });
    const artisans = await tx.user.findMany({
      where: { role: 'ARTISAN', status: 'ACTIVE', showroom: { status: 'PUBLISHED' } },
      orderBy: { id: 'asc' },
      select: { id: true },
      take: 12,
    });
    if (artisans.length < 4) throw new Error('Seed at least four approved public artisans before TASK-RFQ-12.');
    const lockedArtisan = await tx.user.findFirst({
      where: { role: 'ARTISAN', status: 'LOCKED', showroom: { status: 'PUBLISHED' } },
      select: { id: true },
    });
    if (!lockedArtisan) throw new Error('Seed the locked public artisan fixture before TASK-RFQ-12.');
    const [category, stages] = await Promise.all([
      tx.category.findFirst({ where: { name: CATEGORIES[0] }, select: { id: true } }),
      tx.processStage.findMany({ where: { name: { in: STAGES.slice(0, 2) } }, select: { id: true }, orderBy: { sortOrder: 'asc' } }),
    ]);
    if (!category || stages.length !== 2) throw new Error('Seed categories and process stages before TASK-RFQ-12.');

    const now = new Date();
    for (const fixture of REQUESTS) {
      await createRequest(tx, fixture, buyer.id, artisans.map(({ id }) => id), lockedArtisan.id, category.id, stages.map(({ id }) => id), now);
    }
  }, { timeout: 30_000 });
}

export const rfqSeedPlan = {
  requests: REQUESTS.map(({ key, status, bidCount, allotmentCount }) => ({ key, status, bidCount, allotmentCount })),
  bidCount: EXPECTED_BIDS,
  versionCount: EXPECTED_VERSIONS,
  allotmentCount: EXPECTED_ALLOTMENTS,
  k3: { requestQuantity: K3_QUANTITY, bidQuantities: K3_BID_QUANTITIES },
};
