import { TeamIgnoreListStore } from '../stores/TeamIgnoreListStore';
import { OrganizationPage } from './OrganizationPage';
import { OrganizationRepositoryLister } from './OrganizationRepositoryLister';
import { TeamDirectoryRequester } from './TeamDirectoryRequester';
import { TeamFilter } from './TeamFilter';

export class TeamBadgeAnnotator {
    private static readonly settleDelayInMilliseconds = 200;

    private isAnnotationScheduled = false;

    constructor(
        private readonly page: OrganizationPage,
        private readonly directoryRequester: TeamDirectoryRequester,
        private readonly ignoreListStore: TeamIgnoreListStore,
        private readonly teamFilter: TeamFilter,
        private readonly repositoryLister: OrganizationRepositoryLister,
    ) {}

    async annotatePage(): Promise<void> {
        const organization = this.page.organization;
        const user = this.page.user;

        if (!organization || !user) {
            return;
        }

        const listQuery = this.page.repositoryListQuery;
        const [directory, ignoreList, listedRepositoryNames] = await Promise.all([
            this.directoryRequester.requestForUser(user, organization),
            this.ignoreListStore.readIgnoreList(),
            this.teamFilter.isFiltering
                ? this.repositoryLister.listForOrganization(organization, listQuery)
                : undefined,
        ]);

        // GitHub navigates without reloading, so the page may be another organization's or another search by now.
        if (
            !directory ||
            this.page.organization !== organization ||
            this.page.user !== user ||
            this.page.repositoryListQuery !== listQuery
        ) {
            return;
        }

        const shownDirectory = directory.excludeTeams(ignoreList);

        this.page.listRepositoryRows().forEach((row) => {
            row.showTeams(shownDirectory.findTeamsForRepository(row.repositoryName), organization);
        });

        this.teamFilter.show(shownDirectory, this.page, listedRepositoryNames);
    }

    watchForChanges(root: Node): void {
        new MutationObserver(() => {
            // GitHub's rebuilt list would show until the annotation runs, so a filter in use goes back over it at once.
            this.teamFilter.restoreSelection();
            this.scheduleAnnotation();
        }).observe(root, { childList: true, subtree: true });
    }

    private scheduleAnnotation(): void {
        if (this.isAnnotationScheduled) {
            return;
        }

        this.isAnnotationScheduled = true;

        setTimeout(() => {
            this.isAnnotationScheduled = false;

            void this.annotatePage();
        }, TeamBadgeAnnotator.settleDelayInMilliseconds);
    }
}
