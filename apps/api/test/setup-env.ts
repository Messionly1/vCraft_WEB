// Biến môi trường mặc định cho test; CI và máy dev có thể ghi đè (design §12.3).
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ??=
  'postgresql://vcraft:vcraft@localhost:5433/vcraft_test?connect_timeout=2';
process.env.REDIS_URL ??= 'redis://localhost:6380';
process.env.JWT_ACCESS_SECRET ??= 'test-secret-at-least-32-characters-long!!';
process.env.PUBLIC_BASE_URL ??= 'http://localhost:5173';
process.env.WEB_ORIGIN ??= 'http://localhost:5173';
process.env.UPLOAD_DIR ??= './uploads-test';
