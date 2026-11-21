import type { BatchMilestone } from '@prisma/client';
import type { Schema } from '../../contract';
import { batchPublicUrl } from './batch.code';
import type { BatchDetailRow, BatchListRow, BatchRefRow } from './batch.repository';
import type { BatchRef } from './index';

const toDateString = (date: Date): string => date.toISOString().slice(0, 10);

export function toBatchRef(row: BatchRefRow): BatchRef {
  return { ...row, publicUrl: batchPublicUrl(row.code) };
}

export function toMyBatchListItem(row: BatchListRow): Schema<'MyBatchListItem'> {
  return {
    id: row.id,
    code: row.code,
    product: row.product,
    quantity: row.quantity,
    startDate: toDateString(row.startDate),
    status: row.status,
    milestoneCount: row._count.milestones,
    isLinkedToAllotment: row._count.allotments > 0,
    createdAt: row.createdAt.toISOString(),
  };
}

export function toMilestone(
  row: BatchMilestone,
  images: Schema<'ImageRef'>[],
): Schema<'Milestone'> {
  return {
    id: row.id,
    ...(row.stageId === null ? {} : { stageId: row.stageId }),
    stageName: row.stageName,
    performedDate: toDateString(row.performedDate),
    description: row.description,
    images,
    createdAt: row.createdAt.toISOString(),
  };
}

export function toMyBatchDetail(
  row: BatchDetailRow,
  images: Map<string, Schema<'ImageRef'>[]>,
): Schema<'MyBatchDetail'> {
  return {
    id: row.id,
    code: row.code,
    publicUrl: batchPublicUrl(row.code),
    product: row.product,
    quantity: row.quantity,
    startDate: toDateString(row.startDate),
    ...(row.note ? { note: row.note } : {}),
    status: row.status,
    ...(row.completedDate ? { completedDate: toDateString(row.completedDate) } : {}),
    milestones: row.milestones.map((milestone) =>
      toMilestone(milestone, images.get(milestone.id) ?? []),
    ),
    allotments: row.allotments.map(({ allotmentId, allotment }) => ({
      allotmentId,
      quoteRequestTitle: allotment.quoteRequest.title,
      status: allotment.status,
    })),
    version: row.version,
  };
}
