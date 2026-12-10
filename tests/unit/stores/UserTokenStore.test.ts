import { afterEach, describe, expect, it, vi } from 'vitest';

import { UserTokenStore } from '../../../src/stores/UserTokenStore';
import { stubChromeStorage } from '../stubChromeStorage';

describe('UserTokenStore', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('lists the users with a token, in order', async () => {
        stubChromeStorage({ userTokens: { zed: 'one', Ada: 'two', empty: '', broken: 7 } });

        await expect(new UserTokenStore().listUsers()).resolves.toEqual(['Ada', 'zed']);
    });

    it('lists none where nothing is saved', async () => {
        stubChromeStorage();

        await expect(new UserTokenStore().listUsers()).resolves.toEqual([]);
    });

    it.each([
        ['Ada', 'two'],
        ['ada', 'two'],
        ['ADA', 'two'],
        ['other', undefined],
    ])('reads the token for %s as %s', async (user, token) => {
        stubChromeStorage({ userTokens: { zed: 'one', Ada: 'two' } });

        await expect(new UserTokenStore().readTokenForUser(user)).resolves.toBe(token);
    });

    it('saves a trimmed token for a new user, keeping the rest', async () => {
        const storage = stubChromeStorage({ userTokens: { zed: 'one' } });

        await new UserTokenStore().saveTokenForUser('Ada', '  two\n');

        expect(storage.set).toHaveBeenCalledExactlyOnceWith({ userTokens: { zed: 'one', Ada: 'two' } });
    });

    it('replaces the token of a user already saved, however the login is cased', async () => {
        const storage = stubChromeStorage({ userTokens: { zed: 'one', Ada: 'two' } });

        await new UserTokenStore().saveTokenForUser('ada', 'three');

        expect(storage.set).toHaveBeenCalledExactlyOnceWith({ userTokens: { zed: 'one', Ada: 'three' } });
    });

    it('removes a user however the login is cased, keeping the rest', async () => {
        const storage = stubChromeStorage({ userTokens: { zed: 'one', Ada: 'two' } });

        await new UserTokenStore().removeUser('ADA');

        expect(storage.set).toHaveBeenCalledExactlyOnceWith({ userTokens: { zed: 'one' } });
    });

    it('removes nothing for a user never saved', async () => {
        const storage = stubChromeStorage({ userTokens: { zed: 'one' } });

        await new UserTokenStore().removeUser('ada');

        expect(storage.set).toHaveBeenCalledExactlyOnceWith({ userTokens: { zed: 'one' } });
    });
});
