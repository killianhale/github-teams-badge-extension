// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { OrganizationPage } from '../../../src/content/OrganizationPage';
import { TeamFilter } from '../../../src/content/TeamFilter';
import { Team } from '../../../src/models/Team';
import { TeamDirectory } from '../../../src/models/TeamDirectory';

describe('TeamFilter', () => {
    const platform = new Team('Platform', 'platform');
    const design = new Team('Design', 'design');
    const directory = new TeamDirectory(
        'acme',
        new Map([
            ['site', [platform, design]],
            ['api', [platform]],
        ]),
    );
    const listedNames = ['zebra', 'site', 'attic', 'api'];
    const repositoriesTab = `
        <div id="_R_1-list-view-metadata">
            <h2><span id="github-count">4 repositories</span></h2>
            <div><div id="sort" class="mr-2"><button aria-label="Sort by Name ascending">Name</button></div></div>
        </div>
        <ul data-listview-component="items-list"><li>GitHub’s own row</li></ul>`;
    const organizationHome = `
        <form><div class="d-flex flex-wrap">
            <details id="sort-options"><summary class="btn"><span>Sort</span><span class="dropdown-caret"></span></summary></details>
        </div></form>
        <div id="org-repositories"><div class="org-repos repo-list"><ul></ul></div></div>`;
    const page = new OrganizationPage(document);
    let filter: TeamFilter;

    const findMenu = () => document.querySelector('.github-teams-filter-menu') as HTMLDetailsElement;
    const findResults = () => document.querySelector('.github-teams-filter-results') as HTMLElement;
    const findList = () => page.findRepositoryList() as Element;
    const readOptions = () => [...findMenu().querySelectorAll('label')].map((option) => option.textContent?.trim());
    const readResults = () => [...findResults().querySelectorAll('li')].map((result) => result.textContent);
    const readLabel = () => findMenu().querySelector('summary span:not(.dropdown-caret)')?.textContent;
    const readCount = () => document.querySelector('.github-teams-filter-count')?.textContent;
    const chooseOption = (value: string, isChosen = true) => {
        const checkbox = findMenu().querySelector(`input[value="${value}"]`) as HTMLInputElement;

        checkbox.checked = isChosen;
        checkbox.dispatchEvent(new Event('change'));
    };

    beforeEach(() => {
        window.history.pushState({}, '', '/orgs/acme/repositories');
        document.body.innerHTML = repositoriesTab;
        filter = new TeamFilter(document);
        filter.show(directory, page, listedNames);
    });

    it('puts its menu before the sort control, with an icon, offering no team and then each team by name', () => {
        expect(document.querySelector('#sort')?.previousElementSibling).toBe(findMenu());
        expect(findMenu().querySelector('summary svg')?.getAttribute('aria-hidden')).toBe('true');
        expect(findMenu().className).toBe('github-teams-filter-menu github-teams-filter-menu-toolbar');
        expect(findMenu().querySelector('.dropdown-caret')).toBeNull();
        expect(readOptions()).toEqual(['No team', 'Design', 'Platform']);
        expect(readLabel()).toBe('Teams');
    });

    it('leaves GitHub’s list and count showing, and is not filtering, while nothing is chosen', () => {
        expect(filter.isFiltering).toBe(false);
        expect(findList().hasAttribute('data-teams-filter-hidden')).toBe(false);
        expect(document.querySelector('#github-count')?.hasAttribute('data-teams-filter-hidden')).toBe(false);
        expect(readCount()).toBe('');
        expect(readResults()).toEqual([]);
    });

    it('replaces GitHub’s list with the chosen team’s repositories, in GitHub’s order, linked and with their teams', () => {
        chooseOption('platform');

        const links = [...findResults().querySelectorAll('a')].map((link) => link.getAttribute('href'));

        expect(filter.isFiltering).toBe(true);
        expect(findList().hasAttribute('data-teams-filter-hidden')).toBe(true);
        expect(findList().previousElementSibling).toBe(findResults());
        expect(readResults()).toEqual(['sitePlatform, Design', 'apiPlatform']);
        expect(links).toEqual(['/acme/site', '/acme/api']);
        expect(readLabel()).toBe('Teams · 1');
    });

    it('says how many of GitHub’s repositories are shown, in place of GitHub’s count', () => {
        chooseOption('platform');

        const gitHubCount = document.querySelector('#github-count') as Element;

        expect(gitHubCount.hasAttribute('data-teams-filter-hidden')).toBe(true);
        expect(gitHubCount.nextElementSibling?.textContent).toBe('2/4 repositories shown');
    });

    it('shows the repositories no team holds for no team', () => {
        chooseOption('');

        expect(readResults()).toEqual(['zebra', 'attic']);
        expect(readCount()).toBe('2/4 repositories shown');
    });

    it('shows a repository once where several choices match it', () => {
        chooseOption('platform');
        chooseOption('design');
        chooseOption('');

        expect(readResults()).toEqual(['zebra', 'sitePlatform, Design', 'attic', 'apiPlatform']);
        expect(readCount()).toBe('4/4 repositories shown');
        expect(readLabel()).toBe('Teams · 3');
    });

    it('gives GitHub’s list and count back when the last choice is cleared', () => {
        chooseOption('design');
        chooseOption('design', false);

        expect(findList().hasAttribute('data-teams-filter-hidden')).toBe(false);
        expect(document.querySelector('#github-count')?.hasAttribute('data-teams-filter-hidden')).toBe(false);
        expect(readResults()).toEqual([]);
        expect(readCount()).toBe('');
        expect(readLabel()).toBe('Teams');
    });

    it('follows the order GitHub lists its repositories in when that changes', () => {
        chooseOption('platform');

        filter.show(directory, page, ['api', 'attic', 'site', 'zebra']);

        expect(readResults()).toEqual(['apiPlatform', 'sitePlatform, Design']);
    });

    it('shows only what GitHub’s own search still lists', () => {
        chooseOption('platform');

        filter.show(directory, page, ['site']);

        expect(readResults()).toEqual(['sitePlatform, Design']);
        expect(readCount()).toBe('1/1 repositories shown');
    });

    it('falls back to the repositories teams hold, by name, where GitHub’s list could not be read', () => {
        chooseOption('platform');
        chooseOption('');

        filter.show(directory, page, undefined);

        expect(readResults()).toEqual(['apiPlatform', 'sitePlatform, Design']);
        expect(readCount()).toBe('2/2 repositories shown');
    });

    it('changes nothing on the page when shown again as it stands', () => {
        chooseOption('platform');

        const shownMenu = findMenu();
        const shownResults = [...findResults().querySelectorAll('li')];

        filter.show(directory, page, listedNames);

        expect(findMenu()).toBe(shownMenu);
        expect([...findResults().querySelectorAll('li')]).toEqual(shownResults);
        expect(document.querySelectorAll('.github-teams-filter-menu')).toHaveLength(1);
        expect(document.querySelectorAll('.github-teams-filter-count')).toHaveLength(1);
    });

    it('goes back into a header and a list GitHub rebuilt, keeping the choice', () => {
        chooseOption('platform');

        document.body.innerHTML = repositoriesTab;
        filter.show(directory, page, listedNames);

        expect(document.querySelector('#sort')?.previousElementSibling).toBe(findMenu());
        expect(findList().hasAttribute('data-teams-filter-hidden')).toBe(true);
        expect(document.querySelector('#github-count')?.nextElementSibling?.textContent).toBe('2/4 repositories shown');
        expect(readResults()).toEqual(['sitePlatform, Design', 'apiPlatform']);
    });

    it('goes back over a list GitHub rebuilt as soon as it is asked to, with what it last showed', () => {
        chooseOption('platform');

        document.body.innerHTML = repositoriesTab;
        filter.restoreSelection();

        expect(findList().hasAttribute('data-teams-filter-hidden')).toBe(true);
        expect(document.querySelector('#github-count')?.nextElementSibling?.textContent).toBe('2/4 repositories shown');
        expect(readResults()).toEqual(['sitePlatform, Design', 'apiPlatform']);
    });

    it('restores nothing while no team is chosen', () => {
        document.body.innerHTML = repositoriesTab;
        filter.restoreSelection();

        expect(document.querySelector('.github-teams-filter-menu')).toBeNull();
    });

    it('restores nothing over another organization’s list', () => {
        chooseOption('platform');

        window.history.pushState({}, '', '/orgs/other/repositories');
        document.body.innerHTML = repositoriesTab;
        filter.restoreSelection();

        expect(findList().hasAttribute('data-teams-filter-hidden')).toBe(false);
        expect(document.querySelector('.github-teams-filter-results')).toBeNull();
    });

    it('waits where it is for a header GitHub has yet to rebuild, and takes its place when the header arrives', () => {
        chooseOption('platform');

        document.body.innerHTML = '<ul data-listview-component="items-list"><li>GitHub’s own row</li></ul>';
        filter.restoreSelection();

        expect(findList().hasAttribute('data-teams-filter-hidden')).toBe(true);
        expect(readResults()).toEqual(['sitePlatform, Design', 'apiPlatform']);
        expect(document.querySelector('.github-teams-filter-menu')).toBeNull();
        expect(document.querySelector('.github-teams-filter-count')).toBeNull();

        findList().insertAdjacentHTML(
            'beforebegin',
            `<div id="_R_2-list-view-metadata">
                <h3><span id="github-count">4 repositories</span></h3>
                <div><div id="sort" class="mr-2"><button aria-label="Sort by Name ascending">Name</button></div></div>
            </div>`,
        );
        filter.restoreSelection();

        expect(document.querySelector('#sort')?.previousElementSibling).toBe(findMenu());
        expect(document.querySelector('#github-count')?.nextElementSibling?.textContent).toBe('2/4 repositories shown');
    });

    it('offers the new teams and keeps the choices that still exist when the teams change', () => {
        chooseOption('platform');
        chooseOption('design');

        filter.show(new TeamDirectory('acme', new Map([['api', [platform]]])), page, listedNames);

        expect(readOptions()).toEqual(['No team', 'Platform']);
        expect(readResults()).toEqual(['apiPlatform']);
        expect(readLabel()).toBe('Teams · 1');
        expect(document.querySelectorAll('.github-teams-filter-menu')).toHaveLength(1);
    });

    it('starts unfiltered for another organization', () => {
        chooseOption('platform');

        filter.show(new TeamDirectory('other', new Map([['docs', [platform]]])), page, ['docs']);

        expect(filter.isFiltering).toBe(false);
        expect(readResults()).toEqual([]);
        expect(findList().hasAttribute('data-teams-filter-hidden')).toBe(false);
    });

    it('looks like GitHub’s own Sort menu on the organization’s home, and sits before it', () => {
        window.history.pushState({}, '', '/acme');
        document.body.innerHTML = organizationHome;

        new TeamFilter(document).show(directory, page, undefined);

        const summary = findMenu().querySelector('summary') as HTMLElement;

        expect(document.querySelector('#sort-options')?.previousElementSibling).toBe(findMenu());
        expect(findMenu().className).toBe(
            'github-teams-filter-menu details-reset position-relative mt-1 mt-lg-0 ml-1 mr-md-2',
        );
        expect(summary.className).toBe('btn');
        expect(summary.querySelector('svg')).toBeNull();
        expect([...summary.children].map((child) => child.className)).toEqual(['', 'dropdown-caret']);
        expect(readLabel()).toBe('Teams');
    });

    it('shows its results and its own count above the list on the organization’s home, which has no header', () => {
        window.history.pushState({}, '', '/acme');
        document.body.innerHTML = organizationHome;

        new TeamFilter(document).show(directory, page, listedNames);
        chooseOption('design');

        const siblings = [...(findList().parentElement as Element).children].map((child) => child.className);

        expect(siblings).toEqual(['github-teams-filter-count', 'github-teams-filter-results', 'org-repos repo-list']);
        expect(readCount()).toBe('1/4 repositories shown');
        expect(readResults()).toEqual(['sitePlatform, Design']);
        expect(readLabel()).toBe('Teams · 1');
        expect(findMenu().querySelector('.dropdown-caret')?.textContent).toBe('');
    });

    it('takes on the other look when the page turns from the repositories tab into the home', () => {
        chooseOption('platform');

        window.history.pushState({}, '', '/acme');
        document.body.innerHTML = organizationHome;
        filter.show(directory, page, listedNames);

        expect(document.querySelectorAll('.github-teams-filter-menu')).toHaveLength(1);
        expect(findMenu().querySelector('summary')?.className).toBe('btn');
        expect(readLabel()).toBe('Teams · 1');
        expect(readResults()).toEqual(['sitePlatform, Design', 'apiPlatform']);
    });

    it('shows nothing on a page with no repository list', () => {
        document.body.innerHTML = '<main></main>';

        new TeamFilter(document).show(directory, page, listedNames);

        expect(document.querySelector('.github-teams-filter-menu')).toBeNull();
        expect(document.querySelector('.github-teams-filter-results')).toBeNull();
    });

    it('closes its menu on a click anywhere else on the page', () => {
        findMenu().open = true;
        findList().dispatchEvent(new MouseEvent('click', { bubbles: true }));

        expect(findMenu().open).toBe(false);
    });

    it('keeps its menu open on a click inside it, so several teams can be chosen', () => {
        findMenu().open = true;
        (findMenu().querySelector('input') as HTMLInputElement).dispatchEvent(
            new MouseEvent('click', { bubbles: true }),
        );

        expect(findMenu().open).toBe(true);
    });

    it.each([
        ['Escape', false],
        ['a', true],
    ])('on the %s key, leaves its menu open: %s', (key, isOpen) => {
        findMenu().open = true;
        document.dispatchEvent(new KeyboardEvent('keydown', { key }));

        expect(findMenu().open).toBe(isOpen);
    });

    it('takes a click and a key press in its stride before any filter is shown', () => {
        document.body.innerHTML = '<main></main>';

        const errors: unknown[] = [];

        window.addEventListener('error', (event) => errors.push(event.error));
        new TeamFilter(document);

        document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

        expect(errors).toEqual([]);
    });
});
