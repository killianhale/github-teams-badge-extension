import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GitHubClient } from '../../../src/github/GitHubClient';
import { Team } from '../../../src/models/Team';

describe('GitHubClient', () => {
    const fetchMock = vi.fn<typeof fetch>();
    const answerWith = (entries: unknown[], link?: string) =>
        new Response(JSON.stringify(entries), { headers: link ? { link } : {} });

    beforeEach(() => {
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        fetchMock.mockReset();
    });

    it('lists an organization’s teams with the token it was given', async () => {
        fetchMock.mockResolvedValueOnce(answerWith([{ name: 'Platform', slug: 'platform' }]));

        const teams = await new GitHubClient('secret').listTeams('acme');

        expect(teams).toEqual([new Team('Platform', 'platform')]);
        expect(fetchMock).toHaveBeenCalledExactlyOnceWith('https://api.github.com/orgs/acme/teams?per_page=100', {
            headers: {
                Accept: 'application/vnd.github+json',
                Authorization: 'Bearer secret',
                'X-GitHub-Api-Version': '2022-11-28',
            },
        });
    });

    it('reads the login of the user the token belongs to', async () => {
        fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ login: 'ada', id: 7 })));

        await expect(new GitHubClient('secret').readUserLogin()).resolves.toBe('ada');
        expect(fetchMock.mock.calls[0][0]).toBe('https://api.github.com/user');
    });

    it('refuses an answer that names no user', async () => {
        fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ id: 7 })));

        await expect(new GitHubClient('secret').readUserLogin()).rejects.toThrow(
            'GitHub named no user for this token.',
        );
    });

    it('reports the status GitHub refused the user with', async () => {
        fetchMock.mockResolvedValueOnce(new Response('{}', { status: 401 }));

        await expect(new GitHubClient('expired').readUserLogin()).rejects.toThrow('GitHub answered 401 for /user.');
    });

    it('follows the next link until there is none', async () => {
        const secondPage = 'https://api.github.com/organizations/1/team/2/repos?per_page=100&page=2';

        fetchMock
            .mockResolvedValueOnce(
                answerWith([{ name: 'site' }], `<${secondPage}>; rel="next", <${secondPage}>; rel="last"`),
            )
            .mockResolvedValueOnce(answerWith([{ name: 'api' }], `<${secondPage}>; rel="prev"`));

        const names = await new GitHubClient('secret').listTeamRepositoryNames('acme', 'platform');

        expect(names).toEqual(['site', 'api']);
        expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
            'https://api.github.com/orgs/acme/teams/platform/repos?per_page=100',
            secondPage,
        ]);
    });

    it('reports the status GitHub refused with', async () => {
        fetchMock.mockResolvedValueOnce(new Response('{}', { status: 401 }));

        await expect(new GitHubClient('expired').listTeams('acme')).rejects.toThrow(
            'GitHub answered 401 for /orgs/acme/teams.',
        );
    });
});
