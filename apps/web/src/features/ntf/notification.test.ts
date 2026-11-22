import { describe, expect, it } from 'vitest';
import type { Schemas } from '../../shared/api/client';
import type { Notification } from './api';
import { badgeLabel, targetPath } from './notification';

type Target = NonNullable<Notification['target']>;
const request: Target = { type: 'QUOTE_REQUEST', id: 'request' };
const bid: Target = { type: 'BID', id: 'bid', quoteRequestId: request.id };
const allotment: Target = { type: 'ALLOTMENT', id: 'allotment', quoteRequestId: request.id };
const profile: Target = { type: 'ARTISAN_PROFILE', id: 'profile' };
const showroom: Target = { type: 'SHOWROOM', id: 'showroom' };
const buyerRequest = '/mua-si/yeu-cau/request';
const buyerBid = '/mua-si/yeu-cau/request/bao-gia/bid';
const artisanBid = '/xuong/bao-gia/bid';
const artisanWork = '/xuong/phan-viec/allotment';

describe('targetPath', () => {
  const cases: [Notification['type'], Schemas['Role'], Target, string][] = [
    ['NTF_01', 'ARTISAN', request, '/san-yeu-cau/request'],
    ['NTF_02', 'BUYER', bid, buyerRequest],
    ['NTF_02', 'BUYER', request, buyerRequest],
    ['NTF_03', 'BUYER', bid, buyerBid],
    ['NTF_04', 'BUYER', bid, buyerRequest],
    ['NTF_05', 'BUYER', bid, buyerBid],
    ['NTF_05', 'ARTISAN', bid, artisanBid],
    ['NTF_05', 'ARTISAN', allotment, artisanWork],
    ['NTF_06', 'ARTISAN', allotment, artisanWork],
    ['NTF_07', 'ARTISAN', bid, artisanBid],
    ['NTF_08', 'ARTISAN', bid, artisanBid],
    ['NTF_09', 'BUYER', request, buyerRequest],
    ['NTF_09', 'ARTISAN', bid, artisanBid],
    ['NTF_10', 'BUYER', request, buyerRequest],
    ['NTF_10', 'ARTISAN', bid, artisanBid],
    ['NTF_11', 'BUYER', allotment, buyerRequest],
    ['NTF_12', 'BUYER', request, buyerRequest],
    ['NTF_13', 'ARTISAN', allotment, artisanWork],
    ['NTF_14', 'BUYER', request, buyerRequest],
    ['NTF_14', 'ARTISAN', allotment, artisanWork],
    ['NTF_15', 'ARTISAN', allotment, artisanWork],
    ['NTF_16', 'ARTISAN', profile, '/xuong/showroom'],
    ['NTF_16', 'ARTISAN', showroom, '/xuong/showroom'],
    ['NTF_17', 'ARTISAN', profile, '/xuong/ho-so'],
    ['NTF_18', 'ADMIN', profile, '/quan-tri/ho-so/profile'],
  ];
  it.each(cases)('%s for %s with %j opens %s', (type, recipientRole, target, expected) => {
    expect(targetPath({ type, target, recipientRole })).toBe(expected);
  });

  const unavailable: [Notification['type'], Target | undefined][] = [
    ['NTF_03', undefined],
    ['NTF_16', undefined],
    ['NTF_01', { ...request, id: '' }],
    ['NTF_03', { type: 'BID', id: 'bid' }],
    ['NTF_05', { type: 'BID', id: 'bid' }],
    ['NTF_06', bid],
    ['NTF_02', { ...bid, type: 'UNKNOWN' as Target['type'] }],
    ['UNKNOWN' as Notification['type'], request],
  ];
  it.each(unavailable)('%s with unavailable target %j stays on the screen', (type, target) => {
    expect(targetPath({ type, target, recipientRole: 'BUYER' })).toBeNull();
  });
});

describe('badgeLabel', () => {
  it.each([
    [0, null],
    [3, '3'],
    [99, '99'],
    [100, '99+'],
  ] as const)('formats unread count %i', (count, expected) =>
    expect(badgeLabel(count)).toBe(expected),
  );
});
