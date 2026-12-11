// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { OrganizationPage } from '../../../src/content/OrganizationPage';

describe('OrganizationPage', () => {
    const organizationHome = `
        <div id="org-repositories"><ul>
            <li><div><a itemprop="name codeRepository" href="/acme/site">site</a><span class="Label">Private</span></div></li>
            <li><div><a itemprop="name codeRepository" href="/acme/orphan">orphan</a></div></li>
        </ul></div>`;
    const repositoriesTab = `
        <ul><li>
            <div data-listview-item-title-container="true">
                <h3><a href="/acme/api"><span>api</span></a></h3>
                <span data-listview-item-visibility-label="true">Public</span>
            </div>
            <a href="/acme/api/graphs/commit-activity">activity</a>
        </li></ul>`;
    const page = new OrganizationPage(document);
    const visit = (path: string, body: string) => {
        window.history.pushState({}, '', path);
        document.body.innerHTML = body;
    };

    beforeEach(() => visit('/', ''));

    it.each([
        ['/orgs/acme/repositories', repositoriesTab, 'acme'],
        ['/acme', organizationHome, 'acme'],
        ['/acme', '<main>A person’s profile</main>', undefined],
        ['/orgs/acme/teams/platform/repositories', repositoriesTab, undefined],
        ['/orgs/acme/people', '', undefined],
        ['/acme/site', organizationHome, undefined],
    ])('at %s reads the organization as %s', (path, body, organization) => {
        visit(path, body);

        expect(page.organization).toBe(organization);
    });

    it('reads the signed-in user from the page’s head', () => {
        document.head.innerHTML = '<meta name="user-login" content="ada" />';

        expect(page.user).toBe('ada');
    });

    it.each(['', '<meta name="user-login" content="" />'])('reads no user from a head of %j', (head) => {
        document.head.innerHTML = head;

        expect(page.user).toBeUndefined();
    });

    it.each([
        ['/orgs/acme/repositories', '<ul data-listview-component="items-list"></ul>', 'UL'],
        ['/acme', '<div id="org-repositories"><div class="org-repos repo-list"></div></div>', 'DIV'],
    ])('finds the repository list at %s', (path, body, tagName) => {
        visit(path, body);

        expect(page.findRepositoryList()?.tagName).toBe(tagName);
    });

    it.each([
        ['/orgs/acme/repositories', ''],
        ['/orgs/acme/repositories?q=site+sort%3Aname-asc&page=3', 'q=site+sort%3Aname-asc'],
        ['/orgs/acme/repositories?page=2', ''],
        ['/acme', ''],
        ['/acme?q=&type=all&language=&sort=', ''],
        ['/acme?q=site&type=all&language=&sort=name', 'q=site+sort%3Aname-asc'],
        [
            '/acme?q=&type=source&language=typescript&sort=stargazers',
            'q=fork%3Afalse+mirror%3Afalse+language%3Atypescript+sort%3Astars-desc',
        ],
        [
            '/acme?q=&type=private&language=Jupyter+Notebook&sort=',
            'q=visibility%3Aprivate+language%3A%22Jupyter+Notebook%22',
        ],
        ['/acme?type=unheard-of&sort=unheard-of', ''],
    ])('at %s reads the repository list’s query as %j', (path, listQuery) => {
        visit(path, '');

        expect(page.repositoryListQuery).toBe(listQuery);
    });

    it.each(['h2', 'h3'])(
        'finds the repositories tab’s count in an %s, and the control it is sorted with',
        (heading) => {
            visit(
                '/orgs/acme/repositories',
                `<div id="_R_1-list-view-metadata">
                <${heading}><span>25 repositories</span></${heading}>
                <div><div class="mr-2"><button aria-label="Sort by Last pushed descending">Last pushed</button></div></div>
            </div>`,
            );

            expect(page.findRepositoryCount()?.textContent).toBe('25 repositories');
            expect(page.findSortControl()?.className).toBe('mr-2');
        },
    );

    it('finds no count on the organization’s home, and its sort menu as the control it is sorted with', () => {
        visit('/acme', `<details id="sort-options"><summary class="btn">Sort</summary></details>${organizationHome}`);

        expect(page.findRepositoryCount()).toBeNull();
        expect(page.findSortControl()?.id).toBe('sort-options');
    });

    it('finds no sort control on a page without one', () => {
        visit('/acme', organizationHome);

        expect(page.findSortControl()).toBeNull();
    });

    it.each([
        ['/orgs/acme/repositories', true],
        ['/acme', false],
    ])('at %s, being the repositories tab is %s', (path, isRepositoriesTab) => {
        visit(path, '');

        expect(page.isRepositoriesTab).toBe(isRepositoriesTab);
    });

    it('finds no repository list on a page without one', () => {
        visit('/acme', '<main></main>');

        expect(page.findRepositoryList()).toBeNull();
    });

    it.each(['h2', 'h3', 'h4'])('lists the rows of a repositories tab whose row headings are %s', (heading) => {
        visit('/orgs/acme/repositories', repositoriesTab.replaceAll('h3', heading));

        expect(page.listRepositoryRows().map((row) => row.repositoryName)).toEqual(['api']);
    });

    it('lists the rows of the repositories tab by repository name', () => {
        visit('/orgs/acme/repositories', repositoriesTab);

        expect(page.listRepositoryRows().map((row) => row.repositoryName)).toEqual(['api']);
    });

    it('lists the rows of the organization’s home, leaving out one with no visibility label', () => {
        visit('/acme', organizationHome);

        expect(page.listRepositoryRows().map((row) => row.repositoryName)).toEqual(['site']);
    });
});
