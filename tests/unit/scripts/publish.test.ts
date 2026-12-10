import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ChromeWebStore } from '../../../src/publishing/ChromeWebStore';

vi.mock('node:fs');
vi.mock('../../../src/publishing/ChromeWebStore');

describe('the publish entry point', () => {
    const programArguments = process.argv;
    const packageContents = Buffer.from('zip');
    const store = { uploadPackage: vi.fn<(packageContents: Blob) => Promise<void>>(), submitForReview: vi.fn() };

    beforeEach(() => {
        vi.resetModules();
        vi.clearAllMocks();
        vi.spyOn(console, 'log').mockImplementation(() => undefined);
        vi.mocked(readFileSync).mockReturnValue(packageContents);
        vi.mocked(ChromeWebStore.fromEnvironment).mockReturnValue(store as unknown as ChromeWebStore);
    });

    afterEach(() => {
        process.argv = programArguments;
        vi.restoreAllMocks();
    });

    it('reads the store from the environment, uploads the named package, then submits it', async () => {
        process.argv = ['node', 'publish.ts', 'artifacts/extension-1.2.3.zip'];

        await import('../../../scripts/publish');

        expect(ChromeWebStore.fromEnvironment).toHaveBeenCalledExactlyOnceWith(process.env);
        expect(readFileSync).toHaveBeenCalledExactlyOnceWith('artifacts/extension-1.2.3.zip');
        expect(store.uploadPackage).toHaveBeenCalledTimes(1);
        await expect(store.uploadPackage.mock.calls[0][0].text()).resolves.toBe('zip');
        expect(store.submitForReview).toHaveBeenCalledAfter(store.uploadPackage);
        expect(console.log).toHaveBeenCalledExactlyOnceWith(
            'Submitted artifacts/extension-1.2.3.zip to the Chrome Web Store for review.',
        );
    });

    it.each([[[]], [['one.zip', 'two.zip']]])('refuses %j, which is not one package', async (packagePaths) => {
        process.argv = ['node', 'publish.ts', ...packagePaths];

        await expect(import('../../../scripts/publish')).rejects.toThrow(
            'Name the one packed extension to publish: make artifacts-restore tag=<tag>, then make publish.',
        );
        expect(ChromeWebStore.fromEnvironment).not.toHaveBeenCalled();
    });
});
