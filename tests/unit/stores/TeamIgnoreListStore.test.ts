import { afterEach, describe, expect, it, vi } from 'vitest';

import { TeamIgnoreList } from '../../../src/models/TeamIgnoreList';
import { TeamIgnoreListStore } from '../../../src/stores/TeamIgnoreListStore';
import { stubChromeStorage } from '../stubChromeStorage';

describe('TeamIgnoreListStore', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('reads the list that was saved', async () => {
        stubChromeStorage({ ignoredTeams: ['Everyone', 'design'] });

        await expect(new TeamIgnoreListStore().readIgnoreList()).resolves.toEqual(
            new TeamIgnoreList(['Everyone', 'design']),
        );
    });

    it.each([
        [{}, []],
        [{ ignoredTeams: 'Everyone' }, []],
        [{ ignoredTeams: ['Everyone', 7, null] }, ['Everyone']],
    ])('reads %j as %j', async (contents, entries) => {
        stubChromeStorage(contents);

        await expect(new TeamIgnoreListStore().readIgnoreList()).resolves.toEqual(new TeamIgnoreList(entries));
    });

    it('saves the list as its entries', async () => {
        const storage = stubChromeStorage();

        await new TeamIgnoreListStore().saveIgnoreList(new TeamIgnoreList(['Everyone']));

        expect(storage.set).toHaveBeenCalledExactlyOnceWith({ ignoredTeams: ['Everyone'] });
    });
});
