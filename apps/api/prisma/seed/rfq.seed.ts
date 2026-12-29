import type { Prisma, PrismaClient } from '@prisma/client';
import { applyExpiryIfDue } from '../../src/modules/rfq';
import {
  transition,
  type TransitionCode,
  type TransitionInput,
} from '../../src/modules/rfq/rfq.state';
import { fixtureId } from './seed.data';
import { CATEGORIES, STAGES } from './prod.seed';
import { K7_WORKSHOP } from './seed.workshops';
import { addDays, bidClosesAt, vnDate } from '../../src/shared/time/vn';

type Tx = Prisma.TransactionClient;
type RequestState =
  | 'DRAFT'
  | 'SENT'
  | 'BIDDING'
  | 'ACCEPTED'
  | 'IN_PRODUCTION'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'EXPIRED';

type RequestFixture = {
  key: string;
  status: RequestState;
  bidCount: number;
  allotmentCount: number;
  categoryName?: string;
  cancelledBy?: 'BUYER' | 'ADMIN';
  deadlineDaysFromNow?: number;
  postedDaysAgo?: number;
};

const DEFAULT_CATEGORY = 'Quạt giấy';
const FABRIC_CATEGORY = 'Quạt vải / lụa';
const BAMBOO_CATEGORY = 'Quạt nan tre';
const PERFORMANCE_CATEGORY = 'Quạt biểu diễn (múa)';
const K3_CATEGORY = 'Quạt quà tặng in logo';

const REQUESTS: RequestFixture[] = [
  { key: 'draft-1', status: 'DRAFT', bidCount: 0, allotmentCount: 0 },
  {
    key: 'draft-2',
    status: 'DRAFT',
    bidCount: 0,
    allotmentCount: 0,
    categoryName: FABRIC_CATEGORY,
  },
  { key: 'sent-1', status: 'SENT', bidCount: 0, allotmentCount: 0 },
  { key: 'sent-2', status: 'SENT', bidCount: 0, allotmentCount: 0, categoryName: BAMBOO_CATEGORY },
  {
    key: 'sent-3',
    status: 'SENT',
    bidCount: 0,
    allotmentCount: 0,
    categoryName: PERFORMANCE_CATEGORY,
  },
  {
    key: 'sent-4',
    status: 'SENT',
    bidCount: 0,
    allotmentCount: 0,
    categoryName: 'Quạt trang trí treo tường',
    deadlineDaysFromNow: -1,
    postedDaysAgo: 15,
  },
  { key: 'k3-5000', status: 'BIDDING', bidCount: 3, allotmentCount: 0 },
  { key: 'bidding-2', status: 'BIDDING', bidCount: 5, allotmentCount: 0 },
  { key: 'bidding-3', status: 'BIDDING', bidCount: 5, allotmentCount: 0 },
  { key: 'bidding-4', status: 'BIDDING', bidCount: 5, allotmentCount: 0 },
  { key: 'bidding-5', status: 'BIDDING', bidCount: 5, allotmentCount: 0 },
  { key: 'accepted-1', status: 'ACCEPTED', bidCount: 2, allotmentCount: 1 },
  { key: 'accepted-2', status: 'ACCEPTED', bidCount: 2, allotmentCount: 1 },
  {
    key: 'production-1',
    status: 'IN_PRODUCTION',
    bidCount: 2,
    allotmentCount: 2,
    categoryName: FABRIC_CATEGORY,
  },
  { key: 'production-2', status: 'IN_PRODUCTION', bidCount: 2, allotmentCount: 2 },
  {
    key: 'production-3',
    status: 'IN_PRODUCTION',
    bidCount: 2,
    allotmentCount: 2,
    categoryName: PERFORMANCE_CATEGORY,
  },
  { key: 'delivered-1', status: 'DELIVERED', bidCount: 2, allotmentCount: 2 },
  { key: 'delivered-2', status: 'DELIVERED', bidCount: 2, allotmentCount: 2 },
  {
    key: 'cancelled-buyer',
    status: 'CANCELLED',
    bidCount: 2,
    allotmentCount: 0,
    cancelledBy: 'BUYER',
  },
  {
    key: 'cancelled-admin',
    status: 'CANCELLED',
    bidCount: 2,
    allotmentCount: 0,
    cancelledBy: 'ADMIN',
  },
  {
    key: 'expired-sent',
    status: 'EXPIRED',
    bidCount: 0,
    allotmentCount: 0,
    categoryName: FABRIC_CATEGORY,
    deadlineDaysFromNow: -1,
    postedDaysAgo: 15,
  },
  {
    key: 'expired-bidding',
    status: 'EXPIRED',
    bidCount: 1,
    allotmentCount: 0,
    categoryName: BAMBOO_CATEGORY,
    deadlineDaysFromNow: -8, // The bid window closed at midnight seven Vietnam calendar days ago.
    postedDaysAgo: 22,
  },
  {
    key: 'board-1-day',
    status: 'SENT',
    bidCount: 0,
    allotmentCount: 0,
    deadlineDaysFromNow: 1,
    postedDaysAgo: 4,
  },
  {
    key: 'board-3-days',
    status: 'SENT',
    bidCount: 0,
    allotmentCount: 0,
    categoryName: FABRIC_CATEGORY,
    deadlineDaysFromNow: 3,
    postedDaysAgo: 4,
  },
  {
    key: 'board-20-days',
    status: 'SENT',
    bidCount: 0,
    allotmentCount: 0,
    categoryName: BAMBOO_CATEGORY,
    deadlineDaysFromNow: 20,
    postedDaysAgo: 4,
  },
  {
    key: 'board-26-days',
    status: 'SENT',
    bidCount: 0,
    allotmentCount: 0,
    categoryName: FABRIC_CATEGORY,
    deadlineDaysFromNow: 26,
    postedDaysAgo: 4,
  },
];

const EXPECTED_BIDS = REQUESTS.reduce((total, request) => total + request.bidCount, 0);
const EXPECTED_ALLOTMENTS = REQUESTS.reduce((total, request) => total + request.allotmentCount, 0);
const EXPECTED_VERSIONS = 69;
const K3_QUANTITY = 5_000;
const K3_BID_QUANTITIES = [3_000, 2_000, 1_000] as const;
const BUYER_EMAIL = 'buyer1@demo.vcraft.vn';
const ADMIN_EMAIL = 'admin1@vcraft.local';
const buyerId = fixtureId('buyer:1');
const K3_ARTISAN_IDS = [
  fixtureId('artisan:workshop:quat-chang-son'),
  fixtureId('artisan:workshop:quat-tu-tam'),
  fixtureId('artisan:workshop:quat-nghe-thuat-duong-van-doan'),
] as const;
const K7_OPEN_BID_REQUEST_KEYS = ['bidding-4', 'bidding-5'] as const;
const K7_ALLOTMENT_REQUEST_KEY = 'production-3' as const;
const K7_REQUEST_KEYS: readonly string[] = [...K7_OPEN_BID_REQUEST_KEYS, K7_ALLOTMENT_REQUEST_KEY];
const K7_ARTISAN_ID = fixtureId(`artisan:workshop:${K7_WORKSHOP.slug}`);
const K7_SHOWROOM_ID = fixtureId(`showroom:workshop:${K7_WORKSHOP.slug}`);
const K7_EMAIL = `${K7_WORKSHOP.slug}@demo.vcraft.vn`;
const requestId = (key: string) => fixtureId(`rfq:request:${key}`);
const bidId = (key: string, index: number) => fixtureId(`rfq:bid:${key}:${index}`);
const allotmentId = (key: string, index: number) => fixtureId(`rfq:allotment:${key}:${index}`);

// Tên hiển thị trên sàn RFQ công khai: không dùng key fixture.
const TITLES: Record<string, string> = {
  'draft-1': 'Quạt giấy in logo cho lễ kỷ niệm thành lập công ty',
  'draft-2': 'Quạt vải lụa làm quà tặng đối tác cuối năm',
  'sent-1': 'Quạt giấy thư pháp cho hội chợ xuân',
  'sent-2': 'Quạt nan tre in tên trường cho lễ khai giảng',
  'sent-3': 'Quạt múa cho đội văn nghệ phường',
  'sent-4': 'Quạt trang trí treo tường cho chuỗi nhà hàng',
  'k3-5000': 'Đặt 5.000 quạt giấy Chàng Sơn cho hội nghị',
  'bidding-2': 'Quạt giấy in logo tặng khách tham quan bảo tàng',
  'bidding-3': 'Quạt cưới chữ Song Hỷ cho dịch vụ tiệc cưới',
  'bidding-4': 'Quạt vẽ phong cảnh làm quà lưu niệm du lịch',
  'bidding-5': 'Quạt giấy dó cho lớp trải nghiệm làm quạt',
  'accepted-1': 'Quạt in logo cho hội nghị khách hàng',
  'accepted-2': 'Quạt thư pháp chữ Tâm làm quà tri ân',
  'production-1': 'Quạt lụa vẽ sen cho khách sạn',
  'production-2': 'Quạt giấy in hình cho lễ hội mùa hè',
  'production-3': 'Quạt múa cho chương trình biểu diễn Tết',
  'delivered-1': 'Quạt quà tặng cho hội thảo du lịch',
  'delivered-2': 'Quạt trang trí khổ lớn cho quán cà phê',
  'cancelled-buyer': 'Quạt in logo cho sự kiện ra mắt sản phẩm',
  'cancelled-admin': 'Quạt giấy số lượng lớn giao gấp trong tuần',
  'expired-sent': 'Quạt vải in họa tiết cho cửa hàng lưu niệm',
  'expired-bidding': 'Quạt nan tre cho lễ hội làng',
  'board-1-day': 'Quạt giấy dó cho hội nghị cuối tuần',
  'board-3-days': 'Quạt vải in họa tiết cho ngày hội làng',
  'board-20-days': 'Quạt nan tre làm quà tặng doanh nghiệp',
  'board-26-days': 'Quạt lụa vẽ hoa cho sự kiện mùa xuân',
};

function requestTitle(key: string): string {
  const title = TITLES[key];
  if (!title) throw new Error(`Missing RFQ seed title for ${key}`);
  return title;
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
  await transition(
    tx,
    (bidVersionNo === undefined ? input : { ...input, bidVersionNo }) as TransitionInput,
  );
}

async function linkSeedBatch(tx: Tx, allotment: { id: string; artisanId: string }): Promise<void> {
  const batch = await tx.batch.findFirst({
    where: { showroom: { ownerId: allotment.artisanId, status: 'PUBLISHED' } },
    orderBy: { id: 'asc' },
    select: { id: true },
  });
  if (!batch)
    throw new Error(`No eligible public showroom batch found for allotment ${allotment.id}.`);
  await tx.allotmentBatch.create({ data: { allotmentId: allotment.id, batchId: batch.id } });
}

async function createRequest(
  tx: Tx,
  fixture: RequestFixture,
  buyer: string,
  admin: string,
  artisanIds: string[],
  batchArtisanIds: ReadonlySet<string>,
  lockedArtisanId: string,
  categoryId: string,
  stageIds: string[],
  now: Date,
): Promise<void> {
  const id = requestId(fixture.key);
  const deadlineDate = addDays(vnDate(now), fixture.deadlineDaysFromNow ?? 14);
  const deadline = new Date(`${deadlineDate}T00:00:00.000Z`);
  const postedAt =
    fixture.postedDaysAgo === undefined
      ? now
      : new Date(now.getTime() - fixture.postedDaysAgo * 86_400_000);
  const isDraft = fixture.status === 'DRAFT';
  const isK3 = fixture.key === 'k3-5000';
  const quantity = isK3
    ? K3_QUANTITY
    : fixture.key.startsWith('accepted') ||
        fixture.key.startsWith('production') ||
        fixture.key.startsWith('delivered')
      ? 1_000
      : 250;
  await tx.quoteRequest.create({
    data: {
      id,
      buyerId: buyer,
      title: requestTitle(fixture.key),
      categoryId,
      quantity,
      description: isK3
        ? 'Chia đơn cho nhiều xưởng; ưu tiên giao đồng bộ theo lịch hội nghị.'
        : `Đơn sỉ ${quantity.toLocaleString('vi-VN')} chiếc. Xưởng ghi rõ chất liệu nan, thời gian làm và cách đóng gói khi báo giá.`,
      budget: BigInt(quantity * 120_000),
      bidDeadline: deadline,
      bidClosesAt: bidClosesAt(deadlineDate),
      deliveryDeadline: new Date(deadline.getTime() + 30 * 86_400_000),
      postedAt: isDraft ? null : postedAt,
      acceptedAt: ['ACCEPTED', 'IN_PRODUCTION', 'DELIVERED'].includes(fixture.status) ? now : null,
      bidCount: fixture.bidCount,
      allotmentCount: fixture.allotmentCount,
      stages: { connect: stageIds.map((stageId) => ({ id: stageId })) },
    },
  });
  if (fixture.postedDaysAgo !== undefined) {
    // Preserve the historical posting time in immutable seed history.
    await tx.statusHistory.createMany({
      data: [
        {
          quoteRequestId: id,
          entityType: 'QUOTE_REQUEST',
          entityId: id,
          fromStatus: null,
          toStatus: 'DRAFT',
          transitionCode: 'ST-01',
          actorId: buyer,
          createdAt: new Date(postedAt.getTime() - 3_600_000),
        },
        {
          quoteRequestId: id,
          entityType: 'QUOTE_REQUEST',
          entityId: id,
          fromStatus: 'DRAFT',
          toStatus: 'SENT',
          transitionCode: 'ST-02',
          actorId: buyer,
          createdAt: postedAt,
        },
      ],
    });
    await tx.quoteRequest.update({
      where: { id },
      data: { status: 'SENT', version: { increment: 1 } },
    });
  } else {
    await recordTransition(tx, 'ST-01', 'QUOTE_REQUEST', id, id, buyer);
    if (fixture.status !== 'DRAFT') {
      await recordTransition(tx, 'ST-02', 'QUOTE_REQUEST', id, id, buyer);
    }
  }

  const quantities = isK3
    ? [...K3_BID_QUANTITIES]
    : Array.from({ length: fixture.bidCount }, () => Math.ceil(quantity / fixture.bidCount));
  const firstBidOrdinal = REQUESTS.slice(0, REQUESTS.indexOf(fixture)).reduce(
    (total, item) => total + item.bidCount,
    0,
  );
  const submittedBids: Array<{
    id: string;
    artisanId: string;
    versionNo: number;
    quantity: number;
    unitPrice: number;
  }> = [];
  for (let index = 0; index < fixture.bidCount; index += 1) {
    const lockedScenario = ['bidding-2', 'bidding-3', 'production-3'].includes(fixture.key);
    const isK3 = fixture.key === 'k3-5000';
    const isK7 = K7_REQUEST_KEYS.includes(fixture.key);
    const candidateArtisanIds = artisanIds.filter(
      (artisanId) =>
        artisanId !== K7_ARTISAN_ID &&
        ((fixture.status !== 'DELIVERED' && fixture.key !== 'production-3') ||
          batchArtisanIds.has(artisanId)),
    );
    const artisanId = isK3
      ? K3_ARTISAN_IDS[index]!
      : isK7 && index === 0
        ? K7_ARTISAN_ID
        : lockedScenario && index === 0
          ? lockedArtisanId
          : lockedScenario
            ? candidateArtisanIds[(index + REQUESTS.indexOf(fixture)) % candidateArtisanIds.length]!
            : candidateArtisanIds[
                (index + REQUESTS.indexOf(fixture)) % candidateArtisanIds.length
              ]!;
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
            note: 'Nan tre bánh tẻ, giấy dó hai lớp; có thể giao theo từng đợt nếu bên mua cần.',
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
          note: 'Điều chỉnh đơn giá sau khi trao đổi số lượng với bên mua.',
        },
      });
      await tx.bid.update({ where: { id: idBid }, data: { currentVersion: versionNo } });
      await recordTransition(tx, 'ST-13', 'BID', idBid, id, artisanId, versionNo);
    }
    const currentVersion = await tx.bidVersion.findFirstOrThrow({
      where: { bidId: idBid, versionNo: versionCount },
      select: { unitPrice: true },
    });
    submittedBids.push({
      id: idBid,
      artisanId,
      versionNo: versionCount,
      quantity: quantities[index]!,
      unitPrice: currentVersion.unitPrice,
    });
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
    const byAdmin = fixture.cancelledBy === 'ADMIN';
    const code = byAdmin ? 'ST-06' : 'ST-05';
    const reason = byAdmin ? 'Yêu cầu trùng với một yêu cầu khác của cùng bên mua.' : undefined;
    await transition(tx, {
      code,
      entityType: 'QUOTE_REQUEST',
      entityId: id,
      quoteRequestId: id,
      actorId: byAdmin ? admin : buyer,
      reason,
    });
    const cancellation = await tx.statusHistory.findFirstOrThrow({
      where: { quoteRequestId: id, transitionCode: code },
      select: { createdAt: true },
    });
    await tx.quoteRequest.update({
      where: { id },
      data: {
        cancelledBy: byAdmin ? 'ADMIN' : 'BUYER',
        cancelReason: reason,
        cancelledAt: cancellation.createdAt,
      },
    });
    for (const bid of submittedBids) {
      await recordTransition(tx, 'ST-18', 'BID', bid.id, id);
    }
    return;
  }
  if (fixture.status === 'EXPIRED') {
    // The request was created in this transaction and is not visible to other transactions yet.
    const request = await tx.quoteRequest.findUniqueOrThrow({ where: { id } });
    if (!(await applyExpiryIfDue(tx, request, now))) {
      throw new Error(`RFQ fixture "${fixture.key}" is not eligible for expiry.`);
    }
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
    await tx.bid.update({
      where: { id: bid.id },
      data: {
        status: accepted ? 'ACCEPTED' : 'REJECTED',
        ...(accepted ? { acceptedVersion: bid.versionNo } : {}),
      },
    });
    if (!accepted) continue;
    const allotment = await tx.allotment.create({
      data: {
        id: allotmentId(fixture.key, index + 1),
        quoteRequestId: id,
        bidId: bid.id,
        artisanId: bid.artisanId,
        bidVersionNo: bid.versionNo,
        quantity: bid.quantity,
        unitPrice: bid.unitPrice,
        committedDate: new Date(deadline.getTime() + 16 * 86_400_000),
      },
    });
    await recordTransition(tx, 'ST-19', 'ALLOTMENT', allotment.id, id);
    allotments.push({ id: allotment.id, artisanId: bid.artisanId });
  }
  if (fixture.status === 'ACCEPTED') return;

  await recordTransition(tx, 'ST-10', 'QUOTE_REQUEST', id, id);
  await tx.quoteRequest.update({ where: { id }, data: { status: 'IN_PRODUCTION' } });
  // Keep Hoa An in production for K7 while the other artisan demonstrates handover.
  const handedOverAllotment =
    fixture.key === K7_ALLOTMENT_REQUEST_KEY
      ? allotments.find(({ artisanId }) => artisanId !== K7_ARTISAN_ID)
      : undefined;
  for (const [index, allotment] of allotments.entries()) {
    await recordTransition(tx, 'ST-20', 'ALLOTMENT', allotment.id, id, allotment.artisanId);
    const percent =
      fixture.status === 'DELIVERED' || allotment === handedOverAllotment ? 100 : 60 + index * 10;
    await tx.allotment.update({
      where: { id: allotment.id },
      data: { status: 'IN_PRODUCTION', startedAt: now, progressPercent: percent },
    });
    await tx.allotmentProgress.create({
      data: {
        allotmentId: allotment.id,
        percent,
        note:
          percent === 100
            ? 'Đã hoàn thành sản xuất, kiểm phẩm và đóng gói.'
            : 'Đã xong nan và bồi giấy, đang vẽ và hoàn thiện.',
      },
    });
  }
  if (handedOverAllotment) {
    const { id: allotmentId, artisanId } = handedOverAllotment;
    await linkSeedBatch(tx, handedOverAllotment);
    await recordTransition(tx, 'ST-21', 'ALLOTMENT', allotmentId, id, artisanId);
    await tx.allotment.update({
      where: { id: allotmentId },
      data: { status: 'HANDED_OVER', handedOverAt: now, handoverNote: 'Đã giao đủ.' },
    });
    await tx.allotmentProgress.create({
      data: { allotmentId, percent: 100, note: 'Đã bàn giao đủ.' },
    });
  }
  if (fixture.status === 'DELIVERED') {
    for (const allotment of allotments) {
      await linkSeedBatch(tx, allotment);
      await recordTransition(tx, 'ST-21', 'ALLOTMENT', allotment.id, id, allotment.artisanId);
      await tx.allotment.update({
        where: { id: allotment.id },
        data: { status: 'HANDED_OVER', handedOverAt: now, handoverNote: 'Đã giao đủ.' },
      });
      await recordTransition(tx, 'ST-22', 'ALLOTMENT', allotment.id, id, buyer);
      await tx.allotment.update({
        where: { id: allotment.id },
        data: { status: 'DELIVERED', deliveredAt: now },
      });
    }
    await recordTransition(tx, 'ST-11', 'QUOTE_REQUEST', id, id);
    await tx.quoteRequest.update({ where: { id }, data: { status: 'DELIVERED' } });
  }
}

async function resetExistingFixture(tx: Tx, requestIds: string[]): Promise<void> {
  const fixtureBids = await tx.bid.findMany({
    where: { quoteRequestId: { in: requestIds } },
    select: { id: true },
  });
  const bidIds = fixtureBids.map(({ id }) => id);
  const [versions, messages, allotments, allotmentsForFixtureBids] = await Promise.all([
    tx.bidVersion.findMany({ where: { bidId: { in: bidIds } }, select: { id: true } }),
    tx.message.findMany({ where: { bidId: { in: bidIds } }, select: { id: true } }),
    tx.allotment.findMany({
      where: { quoteRequestId: { in: requestIds } },
      select: { id: true, bidId: true },
    }),
    tx.allotment.findMany({
      where: { bidId: { in: bidIds } },
      select: { id: true, quoteRequestId: true },
    }),
  ]);
  const bidIdSet = new Set(bidIds);
  const requestIdSet = new Set(requestIds);
  if (
    allotments.some(({ bidId }) => !bidIdSet.has(bidId)) ||
    allotmentsForFixtureBids.some(({ quoteRequestId }) => !requestIdSet.has(quoteRequestId))
  )
    throw new Error(
      'RFQ-12 fixture allotments cross the fixture boundary; refusing to delete related business data.',
    );

  const versionIds = versions.map(({ id }) => id);
  const messageIds = messages.map(({ id }) => id);
  const allotmentIds = allotments.map(({ id }) => id);
  const targetIds = [...requestIds, ...bidIds, ...allotmentIds];

  await tx.notification.deleteMany({
    where: {
      OR: [{ quoteRequestId: { in: requestIds } }, { targetId: { in: targetIds } }],
    },
  });
  await tx.mediaAttachment.deleteMany({
    where: {
      OR: [
        { ownerType: 'QUOTE_REQUEST', ownerId: { in: requestIds } },
        { ownerType: 'BID_VERSION', ownerId: { in: versionIds } },
        { ownerType: 'MESSAGE', ownerId: { in: messageIds } },
      ],
    },
  });
  await tx.allotmentBatch.deleteMany({ where: { allotmentId: { in: allotmentIds } } });
  await tx.allotmentProgress.deleteMany({ where: { allotmentId: { in: allotmentIds } } });
  await tx.message.deleteMany({ where: { bidId: { in: bidIds } } });
  await tx.allotment.deleteMany({ where: { id: { in: allotmentIds } } });
  await tx.bidVersion.deleteMany({ where: { id: { in: versionIds } } });
  await tx.bid.deleteMany({ where: { id: { in: bidIds } } });

  // Deleting the fixture parent lets the existing FK cascade remove its StatusHistory rows.
  // The database trigger permits that path only after the parent is gone; never set the reset flag.
  await tx.quoteRequest.deleteMany({ where: { id: { in: requestIds } } });
}

export async function seed(prisma: PrismaClient): Promise<void> {
  await prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(3306, 12)`;
      const ids = REQUESTS.map(({ key }) => requestId(key));
      const buyer = await tx.user.findUnique({
        where: { id: buyerId },
        select: { id: true, email: true, role: true },
      });
      if (!buyer || buyer.email !== BUYER_EMAIL || buyer.role !== 'BUYER')
        throw new Error('Seed buyer1 before TASK-RFQ-12.');
      const admin = await tx.user.findUnique({
        where: { email: ADMIN_EMAIL },
        select: { id: true, role: true },
      });
      if (admin?.role !== 'ADMIN') throw new Error(`Seed Admin ${ADMIN_EMAIL} before TASK-RFQ-12.`);

      const namedArtisans = await tx.user.findMany({
        where: {
          id: { in: [...K3_ARTISAN_IDS, K7_ARTISAN_ID] },
          role: 'ARTISAN',
          status: 'ACTIVE',
          showroom: { status: 'PUBLISHED' },
        },
        select: {
          id: true,
          email: true,
          artisanProfile: { select: { status: true } },
          showroom: { select: { status: true, slug: true } },
        },
      });
      if (namedArtisans.length !== K3_ARTISAN_IDS.length + 1)
        throw new Error('Seed the named K3 and K7 artisan fixtures before TASK-RFQ-12.');
      const k7Artisan = namedArtisans.find(({ id }) => id === K7_ARTISAN_ID);
      if (
        k7Artisan?.email !== K7_EMAIL ||
        k7Artisan.artisanProfile?.status !== 'APPROVED' ||
        k7Artisan.showroom?.status !== 'PUBLISHED' ||
        k7Artisan.showroom.slug !== K7_WORKSHOP.slug
      )
        throw new Error(
          `Seed the approved, published ${K7_WORKSHOP.slug} Artisan fixture before TASK-RFQ-12.`,
        );
      const artisans = await tx.user.findMany({
        where: { role: 'ARTISAN', status: 'ACTIVE', showroom: { status: 'PUBLISHED' } },
        orderBy: { id: 'asc' },
        select: { id: true },
        take: 12,
      });
      if (artisans.length < 4)
        throw new Error('Seed at least four approved public artisans before TASK-RFQ-12.');
      const lockedArtisan = await tx.user.findFirst({
        where: {
          role: 'ARTISAN',
          status: 'LOCKED',
          showroom: { status: 'PUBLISHED', batches: { some: {} } },
        },
        select: { id: true },
      });
      if (!lockedArtisan)
        throw new Error('Seed the locked public artisan fixture with a batch before TASK-RFQ-12.');
      const batchArtisanIds = new Set(
        (
          await tx.showroom.findMany({
            where: {
              ownerId: { in: artisans.map(({ id }) => id) },
              status: 'PUBLISHED',
              batches: { some: {} },
            },
            select: { ownerId: true },
          })
        ).map(({ ownerId }) => ownerId),
      );
      if (batchArtisanIds.size < 2) {
        throw new Error(
          'Seed at least two active public artisan fixtures with batches before TASK-RFQ-12.',
        );
      }
      const [categories, stages] = await Promise.all([
        tx.category.findMany({
          where: { name: { in: CATEGORIES } },
          select: { id: true, name: true },
        }),
        tx.processStage.findMany({
          where: { name: { in: STAGES.slice(0, 2) } },
          select: { id: true },
          orderBy: { sortOrder: 'asc' },
        }),
      ]);
      const categoryIds = new Map(categories.map(({ id, name }) => [name, id]));
      const fixtures = REQUESTS.map((fixture) => {
        const categoryName =
          fixture.categoryName ?? (fixture.key === 'k3-5000' ? K3_CATEGORY : DEFAULT_CATEGORY);
        const categoryId = categoryIds.get(categoryName);
        if (!categoryId)
          throw new Error(`Missing category "${categoryName}" for RFQ fixture "${fixture.key}".`);
        return { fixture, categoryId };
      });
      if (stages.length !== 2) throw new Error('Seed process stages before TASK-RFQ-12.');

      await resetExistingFixture(tx, ids);

      // Match the database clock used by the default StatusHistory.createdAt.
      const [clock] = await tx.$queryRaw<Array<{ now: Date }>>`SELECT CURRENT_TIMESTAMP(3) AS now`;
      if (!clock) throw new Error('Could not read the RFQ seed transaction time.');
      const { now } = clock;
      for (const { fixture, categoryId } of fixtures) {
        await createRequest(
          tx,
          fixture,
          buyer.id,
          admin.id,
          artisans.map(({ id }) => id),
          batchArtisanIds,
          lockedArtisan.id,
          categoryId,
          stages.map(({ id }) => id),
          now,
        );
      }
    },
    { timeout: 30_000 },
  );
}

export const rfqSeedPlan = {
  requests: REQUESTS.map(
    ({
      key,
      status,
      bidCount,
      allotmentCount,
      categoryName,
      deadlineDaysFromNow,
      postedDaysAgo,
    }) => ({
      key,
      status,
      bidCount,
      allotmentCount,
      categoryName,
      deadlineDaysFromNow,
      postedDaysAgo,
    }),
  ),
  bidCount: EXPECTED_BIDS,
  versionCount: EXPECTED_VERSIONS,
  allotmentCount: EXPECTED_ALLOTMENTS,
  buyerId,
  buyerEmail: BUYER_EMAIL,
  k3: {
    requestQuantity: K3_QUANTITY,
    bidQuantities: K3_BID_QUANTITIES,
    artisanIds: K3_ARTISAN_IDS,
  },
  k7: {
    workshopSlug: K7_WORKSHOP.slug,
    email: K7_EMAIL,
    artisanId: K7_ARTISAN_ID,
    showroomId: K7_SHOWROOM_ID,
    submittedRequestKeys: K7_OPEN_BID_REQUEST_KEYS,
    allotmentRequestKey: K7_ALLOTMENT_REQUEST_KEY,
  },
};
