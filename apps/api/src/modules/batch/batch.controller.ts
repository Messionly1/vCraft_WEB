import type { Request, Response } from 'express';
import { sysErrors } from '../../shared/http/sys.errors';
import type { BatchInput, BatchListQuery, BatchUpdateInput, MilestoneInput } from './batch.schemas';
import * as service from './batch.service';

function artisanShowroom(req: Request) {
  const user = req.user;
  if (!user?.showroomId) throw sysErrors.create('ERR-SYS-01');
  return { showroomId: user.showroomId, artisanId: user.id };
}

interface BatchParams {
  batchId: string;
}

interface MilestoneParams extends BatchParams {
  milestoneId: string;
}

export async function createBatch(req: Request, res: Response): Promise<void> {
  const { body } = res.locals.input as { body: BatchInput };
  res.status(201).json(await service.createBatch(artisanShowroom(req), body));
}

export async function listMyBatches(req: Request, res: Response): Promise<void> {
  const { query } = res.locals.input as { query: BatchListQuery };
  res.json(await service.listMyBatches(artisanShowroom(req).showroomId, query));
}

export async function getMyBatch(req: Request, res: Response): Promise<void> {
  const { params } = res.locals.input as { params: BatchParams };
  res.json(await service.getMyBatch(artisanShowroom(req), params.batchId));
}

export async function updateBatch(req: Request, res: Response): Promise<void> {
  const { params, body } = res.locals.input as { params: BatchParams; body: BatchUpdateInput };
  res.json(await service.updateBatch(artisanShowroom(req), params.batchId, body));
}

export async function deleteBatch(req: Request, res: Response): Promise<void> {
  const { params } = res.locals.input as { params: BatchParams };
  await service.deleteBatch(artisanShowroom(req).showroomId, params.batchId);
  res.status(204).end();
}

export async function addBatchMilestone(req: Request, res: Response): Promise<void> {
  const { params, body } = res.locals.input as { params: BatchParams; body: MilestoneInput };
  res.status(201).json(await service.addBatchMilestone(artisanShowroom(req), params.batchId, body));
}

export async function updateBatchMilestone(req: Request, res: Response): Promise<void> {
  const { params, body } = res.locals.input as { params: MilestoneParams; body: MilestoneInput };
  res.json(
    await service.updateBatchMilestone(
      artisanShowroom(req),
      params.batchId,
      params.milestoneId,
      body,
    ),
  );
}

export async function deleteBatchMilestone(req: Request, res: Response): Promise<void> {
  const { params } = res.locals.input as { params: MilestoneParams };
  await service.deleteBatchMilestone(
    artisanShowroom(req).showroomId,
    params.batchId,
    params.milestoneId,
  );
  res.status(204).end();
}

export async function completeBatch(req: Request, res: Response): Promise<void> {
  const { params } = res.locals.input as { params: BatchParams };
  res.json(await service.completeBatch(artisanShowroom(req), params.batchId));
}
