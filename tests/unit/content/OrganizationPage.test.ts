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

    it('lists the rows of the repositories tab by repository name', () => {
        visit('/orgs/acme/repositories', repositoriesTab);

        expect(page.listRepositoryRows().map((row) => row.repositoryName)).toEqual(['api']);
    });

    it('lists the rows of the organization’s home, leaving out one with no visibility label', () => {
        visit('/acme', organizationHome);

        expect(page.listRepositoryRows().map((row) => row.repositoryName)).toEqual(['site']);
    });
});
