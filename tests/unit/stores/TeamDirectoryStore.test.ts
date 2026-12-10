import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Team } from '../../../src/models/Team';
import { TeamDirectory } from '../../../src/models/TeamDirectory';
import { TeamDirectoryStore } from '../../../src/stores/TeamDirectoryStore';
import { stubChromeStorage } from '../stubChromeStorage';

describe('TeamDirectoryStore', () => {
    const platform = new Team('Platform', 'platform');
    const directory = new TeamDirectory('acme', new Map([['site', [platform]]]));

    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(10_000);
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('saves a directory under its user and organization, with when it was saved', async () => {
        const storage = stubChromeStorage();

        await new TeamDirectoryStore(1_000).saveForUser('Ada', directory);

        expect(storage.set).toHaveBeenCalledExactlyOnceWith({
            'teamDirectory:ada:acme': { savedAt: 10_000, directory: directory.toJson() },
        });
    });

    it('reads a directory back within its lifetime', async () => {
        stubChromeStorage();

        const store = new TeamDirectoryStore(1_000);

        await store.saveForUser('ada', directory);
        vi.setSystemTime(11_000);

        const stored = await store.readForUser('ADA', 'Acme');

        expect(stored?.findTeamsForRepository('site')).toEqual([platform]);
    });

    it('reads nothing once the lifetime has passed', async () => {
        stubChromeStorage();

        const store = new TeamDirectoryStore(1_000);

        await store.saveForUser('ada', directory);
        vi.setSystemTime(11_001);

        await expect(store.readForUser('ADA', 'Acme')).resolves.toBeUndefined();
    });

    it('reads one user nothing of what another saved', async () => {
        stubChromeStorage();

        const store = new TeamDirectoryStore(1_000);

        await store.saveForUser('ada', directory);

        await expect(store.readForUser('zed', 'acme')).resolves.toBeUndefined();
    });

    it('reads nothing for an organization never saved', async () => {
        stubChromeStorage();

        await expect(new TeamDirectoryStore(1_000).readForUser('ada', 'acme')).resolves.toBeUndefined();
    });
});
