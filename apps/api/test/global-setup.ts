import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';
import type { TestProject } from 'vitest/node';
import { defaultDatabaseUrl, workerDatabaseUrl, workerSchema } from './worker-db';

declare module 'vitest' {
  interface ProvidedContext {
    dbUp: boolean;
  }
}

export default async function setup(project: TestProject) {
  const databaseUrl = process.env.DATABASE_URL ?? defaultDatabaseUrl;
  const prisma = new PrismaClient({ datasourceUrl: databaseUrl });
  try {
    try {
      await prisma.$connect();
    } catch (error) {
      // Connection failures skip DB suites. Configuration and migration errors should surface.
      if (
        !(error instanceof Error) ||
        !('errorCode' in error) ||
        !['P1001', 'P1002', 'P1017'].includes(String(error.errorCode))
      ) {
        throw error;
      }
      project.provide('dbUp', false);
      return;
    }

    const cwd = project.config.root;
    const cli = createRequire(resolve(cwd, 'package.json')).resolve('prisma/build/index.js');
    for (let worker = 1; worker <= project.config.maxWorkers; worker++) {
      const schema = workerSchema(String(worker));
      await prisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
      await prisma.$executeRawUnsafe(`CREATE SCHEMA "${schema}"`);
      execFileSync(process.execPath, [cli, 'migrate', 'deploy'], {
        cwd,
        env: { ...process.env, DATABASE_URL: workerDatabaseUrl(databaseUrl, schema) },
        stdio: 'inherit',
      });
    }
    project.provide('dbUp', true);
  } finally {
    await prisma.$disconnect();
  }
}
