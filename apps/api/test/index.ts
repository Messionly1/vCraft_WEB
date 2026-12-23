/**
 * In a *.int.test.ts file, import describeDb, loginAs and the factories from test/index.
 * describeDb skips the suite, including its setup hooks, when PostgreSQL is unavailable.
 * Each file starts with empty tables. Use beforeEach(resetDb) inside describeDb for
 * per-test isolation. Call await runSeed() for the standard reference data.
 *
 * describeDb('notifications', () => {
 *   it('lists my notifications', async () => {
 *     const { auth } = await loginAs('BUYER');
 *     await auth(request(app).get('/api/v1/me/notifications')).expect(200);
 *   });
 * });
 */
export { dbAvailable, describeDb, resetDb } from './db';
export {
  TEST_PASSWORD,
  createUser,
  createArtisan,
  createShowroom,
  createProduct,
  createQuoteRequest,
} from './factories';
export { loginAs } from './auth';
export { PERMISSION_CLASSES, denialFor, sessionFor, type PermissionClass } from './permissions';
export { runSeed } from './seed';
