import type { Schemas } from '../../shared/api/client';
import type { Notification } from './api';

export function badgeLabel(count: number): string | null {
  if (count <= 0) return null;
  return count > 99 ? '99+' : String(count);
}

type Destination = Pick<Notification, 'type' | 'target'> & { recipientRole: Schemas['Role'] };

export function targetPath({ type, target, recipientRole }: Destination): string | null {
  if (!target?.id) return null;
  const id = encodeURIComponent(target.id);
  const parentId = target.quoteRequestId && encodeURIComponent(target.quoteRequestId);
  const requestId = target.type === 'QUOTE_REQUEST' ? id : parentId;
  const request = requestId ? `/mua-si/yeu-cau/${requestId}` : null;
  const buyerBid = target.type === 'BID' && request ? `${request}/bao-gia/${id}` : null;
  const artisanBid = target.type === 'BID' ? `/xuong/bao-gia/${id}` : null;
  const allotment = target.type === 'ALLOTMENT' ? `/xuong/phan-viec/${id}` : null;

  switch (type) {
    case 'NTF_01':
      return target.type === 'QUOTE_REQUEST' ? `/san-yeu-cau/${id}` : null;
    case 'NTF_02':
    case 'NTF_04':
      return target.type === 'BID' || target.type === 'QUOTE_REQUEST' ? request : null;
    case 'NTF_03':
      return buyerBid;
    case 'NTF_05':
      return recipientRole === 'BUYER' ? buyerBid : (allotment ?? artisanBid);
    case 'NTF_06':
    case 'NTF_13':
    case 'NTF_15':
      return allotment;
    case 'NTF_07':
    case 'NTF_08':
      return artisanBid;
    case 'NTF_09':
    case 'NTF_10':
      if (recipientRole === 'ARTISAN') return artisanBid;
      return target.type === 'QUOTE_REQUEST' || target.type === 'BID' ? request : null;
    case 'NTF_11':
    case 'NTF_12':
      return target.type === 'QUOTE_REQUEST' || target.type === 'ALLOTMENT' ? request : null;
    case 'NTF_14':
      if (recipientRole === 'ARTISAN') return allotment;
      return target.type === 'QUOTE_REQUEST' || target.type === 'ALLOTMENT' ? request : null;
    case 'NTF_16':
      return target.type === 'SHOWROOM' || target.type === 'ARTISAN_PROFILE'
        ? '/xuong/showroom'
        : null;
    case 'NTF_17':
      return target.type === 'ARTISAN_PROFILE' ? '/xuong/ho-so' : null;
    case 'NTF_18':
      return target.type === 'ARTISAN_PROFILE' ? `/quan-tri/ho-so/${id}` : null;
    default:
      return null;
  }
}
