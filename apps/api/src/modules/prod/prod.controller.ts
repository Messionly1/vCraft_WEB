import type { Request, Response } from 'express';
import { sysErrors } from '../../shared/http/sys.errors';
import type {
  ListMyProductsQuery,
  ListProductsQuery,
  ProductInput,
  ProductParams,
  ProductUpdateInput,
} from './prod.schemas';
import * as service from './prod.service';

export async function listCategories(_req: Request, res: Response): Promise<void> {
  const result = await service.listCategories();
  res.set('Cache-Control', 'public, max-age=30').json(result);
}

export async function listProcessStages(_req: Request, res: Response): Promise<void> {
  const result = await service.listProcessStages();
  res.set('Cache-Control', 'public, max-age=30').json(result);
}

export async function listProducts(_req: Request, res: Response): Promise<void> {
  const { query } = res.locals.input as { query: ListProductsQuery };
  const result = await service.listProducts(query);
  res.set('Cache-Control', 'public, max-age=30').json(result);
}

export async function getProduct(_req: Request, res: Response): Promise<void> {
  const { params } = res.locals.input as { params: ProductParams };
  const result = await service.getProduct(params.productId);
  res.set('Cache-Control', 'public, max-age=30').json(result);
}

function artisanShowroom(req: Request) {
  const user = req.user;
  if (!user?.showroomId) throw sysErrors.create('ERR-SYS-01');
  return { showroomId: user.showroomId, uploaderId: user.id };
}

export async function listMyProducts(req: Request, res: Response): Promise<void> {
  const { query } = res.locals.input as { query: ListMyProductsQuery };
  res.json(await service.listMyProducts(artisanShowroom(req).showroomId, query));
}

export async function createProduct(req: Request, res: Response): Promise<void> {
  const { body } = res.locals.input as { body: ProductInput };
  res.status(201).json(await service.createProduct(artisanShowroom(req), body));
}

export async function getMyProduct(req: Request, res: Response): Promise<void> {
  const { params } = res.locals.input as { params: ProductParams };
  res.json(await service.getMyProduct(artisanShowroom(req).showroomId, params.productId));
}

export async function updateProduct(req: Request, res: Response): Promise<void> {
  const { body } = res.locals.input as { body: ProductUpdateInput };
  // Middleware validate body ghi lại locals.input sau khi validate params.
  const productId = req.params.productId as string;
  res.json(await service.updateProduct(artisanShowroom(req), productId, body));
}

export async function deleteProduct(req: Request, res: Response): Promise<void> {
  const { params } = res.locals.input as { params: ProductParams };
  await service.deleteProduct(artisanShowroom(req).showroomId, params.productId);
  res.status(204).end();
}
