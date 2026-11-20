import type { Request, Response } from 'express';
import type { Operation } from '../../contract';
import * as service from './qr.service';

export async function getBatchTrace(_req: Request, res: Response): Promise<void> {
  const { params } = res.locals.input as {
    params: Operation<'getBatchTrace'>['parameters']['path'];
  };
  const trace = await service.getBatchTrace(params.batchCode);
  res.set('Cache-Control', 'public, max-age=30').json(trace);
}
