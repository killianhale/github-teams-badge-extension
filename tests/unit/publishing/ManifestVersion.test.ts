import { describe, expect, it } from 'vitest';

import { ManifestVersion } from '../../../src/publishing/ManifestVersion';

describe('ManifestVersion', () => {
    it.each([
        ['0.1.1', '0.1.2'],
        ['0.1.9', '0.1.10'],
        ['2.14.0', '2.14.1'],
    ])('raises the patch of %s to %s', (version, raisedVersion) => {
        expect(ManifestVersion.raisePatch(`{ "version": "${version}" }`)).toBe(`{ "version": "${raisedVersion}" }`);
    });

    it('changes the version alone, leaving the manifest as it was written', () => {
        const manifest =
            '{\n  "manifest_version": 3,\n  "name": "Teams Badge for GitHub",\n  "version": "0.1.1",\n  "minimum_chrome_version": "120.0.0"\n}\n';

        expect(ManifestVersion.raisePatch(manifest)).toBe(manifest.replace('"0.1.1"', '"0.1.2"'));
    });

    it.each(['{}', '{ "version": "1.2" }', '{ "version": "next" }'])(
        'refuses %j, which names no such version',
        (manifest) => {
            expect(() => ManifestVersion.raisePatch(manifest)).toThrow(
                'The manifest names no version of the form 1.2.3.',
            );
        },
    );
});
