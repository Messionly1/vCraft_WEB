// The production CSP has no 'unsafe-eval'. Zod 4 probes `new Function` when a schema is created and
// the browser reports that as a CSP violation (zod catches it); jitless skips the probe. This module
// must be imported before any module that builds a schema: ShowroomEditorPage imports it first.
import { z } from 'zod';

z.config({ jitless: true });
