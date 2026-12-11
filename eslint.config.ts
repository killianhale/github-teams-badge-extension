import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { includeIgnoreFile } from '@eslint/compat';
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const gitignore = join(import.meta.dirname, '.gitignore');

export default tseslint.config(
    ...(existsSync(gitignore) ? [includeIgnoreFile(gitignore)] : []),

    {
        ignores: ['.yarn/**', 'build/**', 'coverage/**', 'node_modules/**', '**/dist/**'],
    },

    js.configs.recommended,
    tseslint.configs.recommended,

    {
        files: ['**/*.{ts,tsx}'],
        languageOptions: {
            globals: { ...globals.node, ...globals.browser, ...globals.webextensions },
            parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
        },
        rules: {
            '@typescript-eslint/no-namespace': ['error', { allowDeclarations: true }],

            '@typescript-eslint/consistent-type-definitions': ['warn', 'interface'],
            eqeqeq: ['warn', 'smart'],

            '@typescript-eslint/no-unused-vars': [
                'error',
                { argsIgnorePattern: '^_$', varsIgnorePattern: '^_$', caughtErrorsIgnorePattern: '^_$' },
            ],

            '@typescript-eslint/no-empty-object-type': ['error', { allowInterfaces: 'with-single-extends' }],

            '@typescript-eslint/no-explicit-any': 'error',
        },
    },

    {
        files: ['**/*.{js,jsx,mjs,cjs}'],
        rules: {
            'no-restricted-syntax': [
                'error',
                {
                    selector: 'Program',
                    message:
                        'This repo is TypeScript. Rename to .ts or .tsx, or ignore this path here and say which tool refuses anything else.',
                },
            ],
        },
    },

    // Must stay last so it can switch off anything that fights Prettier.
    prettier,
);
