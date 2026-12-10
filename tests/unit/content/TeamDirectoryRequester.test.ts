import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TeamDirectoryRequester } from '../../../src/content/TeamDirectoryRequester';
import { Team } from '../../../src/models/Team';
import { TeamDirectory } from '../../../src/models/TeamDirectory';

describe('TeamDirectoryRequester', () => {
    const platform = new Team('Platform', 'platform');
    const directory = new TeamDirectory('acme', new Map([['site', [platform]]]));
    const sendMessage = vi.fn();

    beforeEach(() => {
        vi.stubGlobal('chrome', { runtime: { sendMessage } });
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
        sendMessage.mockReset();
    });

    it('asks the background for the organization’s directory', async () => {
        sendMessage.mockResolvedValue({ directory: directory.toJson() });

        const received = await new TeamDirectoryRequester().requestForUser('ada', 'acme');

        expect(sendMessage).toHaveBeenCalledExactlyOnceWith({ organization: 'acme', user: 'ada' });
        expect(received?.findTeamsForRepository('site')).toEqual([platform]);
    });

    it('asks once for a user’s organization, however often it is requested', async () => {
        sendMessage.mockResolvedValue({ directory: directory.toJson() });

        const requester = new TeamDirectoryRequester();

        await Promise.all([requester.requestForUser('ada', 'acme'), requester.requestForUser('ada', 'acme')]);
        await requester.requestForUser('ada', 'other');
        await requester.requestForUser('zed', 'acme');

        expect(sendMessage.mock.calls).toEqual([
            [{ organization: 'acme', user: 'ada' }],
            [{ organization: 'other', user: 'ada' }],
            [{ organization: 'acme', user: 'zed' }],
        ]);
    });

    it('warns with the problem and gives no directory where the background reports one', async () => {
        sendMessage.mockResolvedValue({ problem: 'No GitHub token is saved for ada.' });

        await expect(new TeamDirectoryRequester().requestForUser('ada', 'acme')).resolves.toBeUndefined();
        expect(console.warn).toHaveBeenCalledExactlyOnceWith(
            'Teams Badge for GitHub: No GitHub token is saved for ada.',
        );
    });

    it.each([
        [new Error('Extension context invalidated.'), 'Extension context invalidated.'],
        ['asleep', 'asleep'],
    ])('warns and gives no directory where the background cannot be reached with %j', async (rejection, problem) => {
        sendMessage.mockRejectedValue(rejection);

        await expect(new TeamDirectoryRequester().requestForUser('ada', 'acme')).resolves.toBeUndefined();
        expect(console.warn).toHaveBeenCalledExactlyOnceWith(`Teams Badge for GitHub: ${problem}`);
    });

    it('asks again after a request that gave no directory, and warns of the same problem once', async () => {
        sendMessage
            .mockResolvedValueOnce({ problem: 'No GitHub token is saved for ada.' })
            .mockResolvedValueOnce({ problem: 'No GitHub token is saved for ada.' })
            .mockResolvedValue({ directory: directory.toJson() });

        const requester = new TeamDirectoryRequester();

        await requester.requestForUser('ada', 'acme');
        await requester.requestForUser('ada', 'acme');

        const received = await requester.requestForUser('ada', 'acme');

        expect(sendMessage).toHaveBeenCalledTimes(3);
        expect(console.warn).toHaveBeenCalledTimes(1);
        expect(received?.findTeamsForRepository('site')).toEqual([platform]);
    });
});
