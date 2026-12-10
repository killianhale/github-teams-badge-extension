// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OrganizationPage } from '../../../src/content/OrganizationPage';
import { RepositoryRow } from '../../../src/content/RepositoryRow';
import { TeamBadgeAnnotator } from '../../../src/content/TeamBadgeAnnotator';
import { TeamDirectoryRequester } from '../../../src/content/TeamDirectoryRequester';
import { Team } from '../../../src/models/Team';
import { TeamDirectory } from '../../../src/models/TeamDirectory';
import { TeamIgnoreList } from '../../../src/models/TeamIgnoreList';
import { TeamIgnoreListStore } from '../../../src/stores/TeamIgnoreListStore';

vi.mock('../../../src/content/OrganizationPage');
vi.mock('../../../src/content/RepositoryRow');
vi.mock('../../../src/content/TeamDirectoryRequester');
vi.mock('../../../src/stores/TeamIgnoreListStore');

describe('TeamBadgeAnnotator', () => {
    const platform = new Team('Platform', 'platform');
    const everyone = new Team('Everyone', 'everyone');
    const directory = new TeamDirectory('acme', new Map([['site', [platform, everyone]]]));
    const organization = vi.fn<() => string | undefined>();
    const user = vi.fn<() => string | undefined>();
    const page = vi.mocked(new OrganizationPage(document));
    const requester = vi.mocked(new TeamDirectoryRequester());
    const siteRow = vi.mocked(new RepositoryRow('site', document.body));
    const apiRow = vi.mocked(new RepositoryRow('api', document.body));
    const ignoreListStore = vi.mocked(new TeamIgnoreListStore());
    const annotator = new TeamBadgeAnnotator(page, requester, ignoreListStore);

    Object.defineProperty(page, 'organization', { get: organization });
    Object.defineProperty(page, 'user', { get: user });
    Object.defineProperty(siteRow, 'repositoryName', { value: 'site' });
    Object.defineProperty(apiRow, 'repositoryName', { value: 'api' });

    beforeEach(() => {
        vi.clearAllMocks();
        organization.mockReturnValue('acme');
        user.mockReturnValue('ada');
        requester.requestForUser.mockResolvedValue(directory);
        page.listRepositoryRows.mockReturnValue([siteRow, apiRow]);
        ignoreListStore.readIgnoreList.mockResolvedValue(new TeamIgnoreList([]));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('shows each row the teams the directory has for its repository', async () => {
        await annotator.annotatePage();

        expect(requester.requestForUser).toHaveBeenCalledExactlyOnceWith('ada', 'acme');
        expect(siteRow.showTeams).toHaveBeenCalledExactlyOnceWith([platform, everyone], 'acme');
        expect(apiRow.showTeams).toHaveBeenCalledExactlyOnceWith([], 'acme');
    });

    it('leaves out the teams on the ignore list', async () => {
        ignoreListStore.readIgnoreList.mockResolvedValue(new TeamIgnoreList(['Everyone']));

        await annotator.annotatePage();

        expect(siteRow.showTeams).toHaveBeenCalledExactlyOnceWith([platform], 'acme');
    });

    it('asks for nothing away from an organization’s repositories', async () => {
        organization.mockReturnValue(undefined);

        await annotator.annotatePage();

        expect(requester.requestForUser).not.toHaveBeenCalled();
    });

    it('asks for nothing where nobody is signed in', async () => {
        user.mockReturnValue(undefined);

        await annotator.annotatePage();

        expect(requester.requestForUser).not.toHaveBeenCalled();
    });

    it('shows nothing where the page became another user’s while it waited', async () => {
        user.mockReturnValueOnce('ada').mockReturnValue('zed');

        await annotator.annotatePage();

        expect(page.listRepositoryRows).not.toHaveBeenCalled();
    });

    it('shows nothing where no directory came back', async () => {
        requester.requestForUser.mockResolvedValue(undefined);

        await annotator.annotatePage();

        expect(page.listRepositoryRows).not.toHaveBeenCalled();
    });

    it('shows nothing where the page became another organization’s while it waited', async () => {
        organization.mockReturnValueOnce('acme').mockReturnValue('other');

        await annotator.annotatePage();

        expect(page.listRepositoryRows).not.toHaveBeenCalled();
    });

    it('annotates once after a burst of changes to the page has settled', async () => {
        vi.useFakeTimers();
        annotator.watchForChanges(document.body);

        document.body.append(document.createElement('li'));
        await vi.advanceTimersByTimeAsync(100);
        document.body.append(document.createElement('li'));
        await vi.advanceTimersByTimeAsync(99);

        expect(requester.requestForUser).not.toHaveBeenCalled();

        await vi.advanceTimersByTimeAsync(1);

        expect(requester.requestForUser).toHaveBeenCalledTimes(1);

        document.body.append(document.createElement('li'));
        await vi.advanceTimersByTimeAsync(200);

        expect(requester.requestForUser).toHaveBeenCalledTimes(2);
    });
});
