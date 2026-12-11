import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OrganizationRepositoryLister } from '../../../src/content/OrganizationRepositoryLister';

describe('OrganizationRepositoryLister', () => {
    const fetchMock = vi.fn<typeof fetch>();
    const answerWithPage = (repositoryNames: string[], pageCount?: number) =>
        new Response(
            JSON.stringify({
                payload: { orgReposPageRoute: { pageCount, repositories: repositoryNames.map((name) => ({ name })) } },
            }),
        );

    beforeEach(() => {
        vi.stubGlobal('fetch', fetchMock);
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
        fetchMock.mockReset();
    });

    it('asks GitHub’s own repository list for its JSON, searched and sorted as the page is', async () => {
        fetchMock.mockResolvedValueOnce(answerWithPage(['site', 'api'], 1));

        const listed = await new OrganizationRepositoryLister().listForOrganization('acme', 'q=sort%3Aname-asc');

        expect(listed).toEqual(['site', 'api']);
        expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/orgs/acme/repositories?q=sort%3Aname-asc&page=1', {
            headers: {
                Accept: 'application/json',
                'GitHub-Verified-Fetch': 'true',
                'X-Requested-With': 'XMLHttpRequest',
            },
        });
    });

    it('reads every page the first one counts, keeping GitHub’s order', async () => {
        fetchMock
            .mockResolvedValueOnce(answerWithPage(['site'], 3))
            .mockResolvedValueOnce(answerWithPage(['api']))
            .mockResolvedValueOnce(answerWithPage(['vault']));

        await expect(new OrganizationRepositoryLister().listForOrganization('acme', '')).resolves.toEqual([
            'site',
            'api',
            'vault',
        ]);
        expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
            '/orgs/acme/repositories?&page=1',
            '/orgs/acme/repositories?&page=2',
            '/orgs/acme/repositories?&page=3',
        ]);
    });

    it.each([[{ payload: { orgReposPageRoute: {} } }], [{ payload: {} }], [{}]])(
        'lists nothing from an answer shaped %j',
        async (answer) => {
            fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(answer)));

            await expect(new OrganizationRepositoryLister().listForOrganization('acme', '')).resolves.toEqual([]);
            expect(fetchMock).toHaveBeenCalledTimes(1);
        },
    );

    it('reads a list once for each organization and query, however often it is asked for', async () => {
        fetchMock.mockImplementation(() => Promise.resolve(answerWithPage(['site'], 1)));

        const lister = new OrganizationRepositoryLister();

        await Promise.all([lister.listForOrganization('acme', ''), lister.listForOrganization('acme', '')]);
        await lister.listForOrganization('acme', 'q=site');
        await lister.listForOrganization('other', '');

        expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
            '/orgs/acme/repositories?&page=1',
            '/orgs/acme/repositories?q=site&page=1',
            '/orgs/other/repositories?&page=1',
        ]);
    });

    it.each([
        [() => Promise.resolve(new Response('', { status: 404 })), 'GitHub answered 404 for /orgs/acme/repositories?.'],
        [() => Promise.reject(new Error('Failed to fetch')), 'Failed to fetch'],
        [() => Promise.reject('offline'), 'offline'],
    ])('warns and gives no list where GitHub cannot be read, then asks again next time', async (fail, problem) => {
        fetchMock.mockImplementationOnce(fail).mockResolvedValueOnce(answerWithPage(['site'], 1));

        const lister = new OrganizationRepositoryLister();

        await expect(lister.listForOrganization('acme', '')).resolves.toBeUndefined();
        expect(console.warn).toHaveBeenCalledExactlyOnceWith(`Teams Badge for GitHub: ${problem}`);
        await expect(lister.listForOrganization('acme', '')).resolves.toEqual(['site']);
    });
});
