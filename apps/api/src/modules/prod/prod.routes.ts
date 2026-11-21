// Router của module PROD (phụ trách: Trí). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: prod.routes.ts → prod.controller.ts → prod.service.ts → prod.repository.ts (xem modules/_template).
import { Router } from 'express';
import { authenticate, requireApprovedArtisan, requireRole } from '../../shared/auth/authenticate';
import { validate } from '../../shared/http/validate';
import * as controller from './prod.controller';
import { prodErrors } from './prod.errors';
import {
  listMyProductsQuery,
  listProductsQuery,
  productInput,
  productParams,
  productUpdateInput,
} from './prod.schemas';

export const prodRouter = Router();

prodRouter.get('/categories', controller.listCategories);
prodRouter.get('/process-stages', controller.listProcessStages);

const artisan = [requireRole('ARTISAN'), requireApprovedArtisan];
const validateProductId = validate(
  { params: productParams },
  'ERR-PROD-04',
  prodErrors.messages['ERR-PROD-04'],
);

prodRouter.get(
  '/products',
  validate({ query: listProductsQuery }, 'ERR-PROD-01', prodErrors.messages['ERR-PROD-01']),
  controller.listProducts,
);
prodRouter.get('/products/:productId', validateProductId, controller.getProduct);

prodRouter.get(
  '/me/products',
  authenticate('listMyProducts'),
  ...artisan,
  validate({ query: listMyProductsQuery }, 'ERR-PROD-01', prodErrors.messages['ERR-PROD-01']),
  controller.listMyProducts,
);
prodRouter.post(
  '/me/products',
  authenticate('createProduct'),
  ...artisan,
  validate({ body: productInput }, 'ERR-PROD-01', prodErrors.messages['ERR-PROD-01']),
  controller.createProduct,
);
prodRouter.get(
  '/me/products/:productId',
  authenticate('getMyProduct'),
  ...artisan,
  validateProductId,
  controller.getMyProduct,
);
prodRouter.patch(
  '/me/products/:productId',
  authenticate('updateProduct'),
  ...artisan,
  validateProductId,
  validate({ body: productUpdateInput }, 'ERR-PROD-01', prodErrors.messages['ERR-PROD-01']),
  controller.updateProduct,
);
prodRouter.delete(
  '/me/products/:productId',
  authenticate('deleteProduct'),
  ...artisan,
  validateProductId,
  controller.deleteProduct,
);
