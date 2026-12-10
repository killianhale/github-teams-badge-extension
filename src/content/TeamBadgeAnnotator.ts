import { TeamIgnoreListStore } from '../stores/TeamIgnoreListStore';
import { OrganizationPage } from './OrganizationPage';
import { TeamDirectoryRequester } from './TeamDirectoryRequester';

export class TeamBadgeAnnotator {
    private static readonly settleDelayInMilliseconds = 200;

    private isAnnotationScheduled = false;

    constructor(
        private readonly page: OrganizationPage,
        private readonly directoryRequester: TeamDirectoryRequester,
        private readonly ignoreListStore: TeamIgnoreListStore,
    ) {}

    async annotatePage(): Promise<void> {
        const organization = this.page.organization;
        const user = this.page.user;

        if (!organization || !user) {
            return;
        }

        const [directory, ignoreList] = await Promise.all([
            this.directoryRequester.requestForUser(user, organization),
            this.ignoreListStore.readIgnoreList(),
        ]);

        // GitHub navigates without reloading, so the page may be another organization's by now.
        if (!directory || this.page.organization !== organization || this.page.user !== user) {
            return;
        }

        this.page.listRepositoryRows().forEach((row) => {
            const teams = directory.findTeamsForRepository(row.repositoryName);

            row.showTeams(
                teams.filter((team) => !ignoreList.ignores(team)),
                organization,
            );
        });
    }

    watchForChanges(root: Node): void {
        new MutationObserver(() => this.scheduleAnnotation()).observe(root, { childList: true, subtree: true });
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
