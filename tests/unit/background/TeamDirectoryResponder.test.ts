import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TeamDirectoryResponder } from '../../../src/background/TeamDirectoryResponder';
import { GitHubClient } from '../../../src/github/GitHubClient';
import { TeamDirectoryLoader } from '../../../src/github/TeamDirectoryLoader';
import { Team } from '../../../src/models/Team';
import { TeamDirectory } from '../../../src/models/TeamDirectory';
import { TeamDirectoryStore } from '../../../src/stores/TeamDirectoryStore';
import { UserTokenStore } from '../../../src/stores/UserTokenStore';

vi.mock('../../../src/github/GitHubClient');
vi.mock('../../../src/github/TeamDirectoryLoader');
vi.mock('../../../src/stores/TeamDirectoryStore');
vi.mock('../../../src/stores/UserTokenStore');

describe('TeamDirectoryResponder', () => {
    const directory = new TeamDirectory('acme', new Map([['site', [new Team('Platform', 'platform')]]]));
    const tokenStore = vi.mocked(new UserTokenStore());
    const directoryStore = vi.mocked(new TeamDirectoryStore(0));
    const responder = new TeamDirectoryResponder(tokenStore, directoryStore);

    beforeEach(() => {
        vi.clearAllMocks();
        directoryStore.readForUser.mockResolvedValue(undefined);
        tokenStore.readTokenForUser.mockResolvedValue('secret');
        vi.mocked(TeamDirectoryLoader.prototype.loadForOrganization).mockResolvedValue(directory);
    });

    it('answers with the stored directory without asking GitHub', async () => {
        directoryStore.readForUser.mockResolvedValue(directory);

        await expect(responder.respondToRequest({ organization: 'acme', user: 'ada' })).resolves.toEqual({
            directory: directory.toJson(),
        });
        expect(directoryStore.readForUser).toHaveBeenCalledExactlyOnceWith('ada', 'acme');
        expect(TeamDirectoryLoader).not.toHaveBeenCalled();
    });

    it('loads the directory with the saved token, and stores it', async () => {
        await expect(responder.respondToRequest({ organization: 'acme', user: 'ada' })).resolves.toEqual({
            directory: directory.toJson(),
        });
        expect(tokenStore.readTokenForUser).toHaveBeenCalledExactlyOnceWith('ada');
        expect(GitHubClient).toHaveBeenCalledExactlyOnceWith('secret');
        expect(TeamDirectoryLoader.prototype.loadForOrganization).toHaveBeenCalledExactlyOnceWith('acme');
        expect(directoryStore.saveForUser).toHaveBeenCalledExactlyOnceWith('ada', directory);
    });

    it('says a token is needed where none is saved for the user', async () => {
        tokenStore.readTokenForUser.mockResolvedValue(undefined);

        await expect(responder.respondToRequest({ organization: 'acme', user: 'ada' })).resolves.toEqual({
            problem: 'No GitHub token is saved for ada. Add one in the extension options.',
        });
        expect(TeamDirectoryLoader).not.toHaveBeenCalled();
    });

    it.each([
        [new Error('GitHub answered 401 for /orgs/acme/teams.'), 'GitHub answered 401 for /orgs/acme/teams.'],
        ['offline', 'offline'],
    ])('answers with the problem when loading rejects with %j', async (rejection, problem) => {
        vi.mocked(TeamDirectoryLoader.prototype.loadForOrganization).mockRejectedValue(rejection);

        await expect(responder.respondToRequest({ organization: 'acme', user: 'ada' })).resolves.toEqual({ problem });
        expect(directoryStore.saveForUser).not.toHaveBeenCalled();
    });

    it.each([undefined, {}, { organization: 7, user: 'ada' }, { organization: 'acme' }])(
        'refuses %j, which names no organization or no user',
        async (request) => {
            await expect(responder.respondToRequest(request)).resolves.toEqual({
                problem: 'The request names no organization or no user.',
            });
        },
    );
});
