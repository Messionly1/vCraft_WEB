import { defineConfig } from 'vitest/config';

// Unit test chạy không cần DB. Integration test (cần db-test, redis-test) đặt tên *.int.test.ts
// và dùng helper trong test/ (TASK-SYS-04).
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'test/**/*.test.ts', 'prisma/**/*.test.ts'],
    setupFiles: ['test/setup-env.ts'],
    globalSetup: ['test/global-setup.ts'],
    pool: 'forks',
    // Files share the test Redis database, including rate-limit and lock keys.
    maxWorkers: 1,
    testTimeout: 15000,
  },
});
