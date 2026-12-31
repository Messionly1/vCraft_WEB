// Ghép middleware chung và router của 13 module (design §2, §3.1, §10.1). Phụ trách: Thắng.
// Thêm route mới: khai báo trong modules/<mod>/<mod>.routes.ts, KHÔNG sửa file này.
import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './shared/http/errorHandler';
import { getHealth } from './shared/http/health.routes';
import { rateLimit } from './shared/redis/rateLimit';
import { admRouter } from './modules/adm/adm.routes';
import { authRouter } from './modules/auth/auth.routes';
import { batchRouter } from './modules/batch/batch.routes';
import { bidRouter } from './modules/bid/bid.routes';
import { homeRouter } from './modules/home/home.routes';
import { mapRouter } from './modules/map/map.routes';
import { mediaRouter } from './modules/media/media.routes';
import { newsRouter } from './modules/news/news.routes';
import { ntfRouter } from './modules/ntf/ntf.routes';
import { prodRouter } from './modules/prod/prod.routes';
import { qrRouter } from './modules/qr/qr.routes';
import { rfqRouter } from './modules/rfq/rfq.routes';
import { showRouter } from './modules/show/show.routes';

export function createApp(): Express {
  const app = express();
  // Số proxy tin cậy đứng trước api (design §9.3). Mặc định 0: không đọc X-Forwarded-For, tránh client
  // tự gửi header để lách rate-limit. Sau nginx (compose production) đặt TRUST_PROXY=1.
  app.set('trust proxy', env.TRUST_PROXY);
  app.disable('x-powered-by');

  app.use(helmet());
  app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));

  // Ảnh công khai. Bản demo do nginx phục vụ; khi dev api tự phục vụ (design §2).
  if (env.NODE_ENV !== 'production') {
    app.use(
      '/media',
      express.static(path.resolve(env.UPLOAD_DIR, 'public'), { immutable: true, maxAge: '365d' }),
    );
  }

  const api = express.Router();
  const apiLimit = { prefix: 'rl:api:ip', limit: env.API_RATE_LIMIT_PER_MIN, windowSeconds: 60 };
  // A slow Redis rate-limit lookup must not delay the health probe beyond its budget.
  api.get('/health', rateLimit(apiLimit, 500), getHealth);
  api.use(rateLimit(apiLimit));
  api.use((_req, res, next) => {
    // Mặc định không cache; route công khai tự đặt `public, max-age=30` (design §9.2 quy tắc 6)
    res.set('Cache-Control', 'private, no-store');
    next();
  });
  for (const router of [
    authRouter,
    admRouter,
    newsRouter,
    mapRouter,
    ntfRouter,
    homeRouter,
    showRouter,
    prodRouter,
    batchRouter,
    qrRouter,
    mediaRouter,
    rfqRouter,
    bidRouter,
  ]) {
    api.use(router);
  }
  api.use(notFoundHandler);

  app.use('/api/v1', api);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
