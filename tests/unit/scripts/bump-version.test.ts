import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

import { ManifestVersion } from '../../../src/publishing/ManifestVersion';

vi.mock('node:fs');
vi.mock('../../../src/publishing/ManifestVersion');

describe('the bump-version entry point', () => {
    it('writes the manifest back with its patch raised', async () => {
        vi.mocked(readFileSync).mockReturnValue('{ "version": "0.1.1" }');
        vi.mocked(ManifestVersion.raisePatch).mockReturnValue('{ "version": "0.1.2" }');

        await import('../../../scripts/bump-version');

        expect(readFileSync).toHaveBeenCalledExactlyOnceWith('public/manifest.json', 'utf-8');
        expect(ManifestVersion.raisePatch).toHaveBeenCalledExactlyOnceWith('{ "version": "0.1.1" }');
        expect(writeFileSync).toHaveBeenCalledExactlyOnceWith('public/manifest.json', '{ "version": "0.1.2" }');
    });
});
