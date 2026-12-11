// ESLint flat config cho cả monorepo (TASK-SYS-01)
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/coverage/**',
      '**/*.gen.ts',
      'apps/api/prisma/migrations/**',
      // Editor extension runtime, git-ignored but still picked up by `eslint .`.
      '.github/modernize/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['apps/api/**/*.ts'],
    languageOptions: { globals: globals.node },
    rules: {
      // Quy ước 4 lớp (design §3.1): chỉ repository được dùng Prisma; controller không import repository
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '**/modules/*/*.repository',
                '**/modules/*/*.service',
                '**/modules/*/*.mapper',
              ],
              message: 'Module khác chỉ được gọi qua index.ts của module đó (design §3.3).',
            },
          ],
        },
      ],
    },
  },
  {
    // Bên trong chính module thì được import file cùng module
    files: ['apps/api/src/modules/**/*.ts'],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
);
