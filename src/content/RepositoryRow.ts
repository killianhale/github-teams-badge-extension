import { Team } from '../models/Team';

export class RepositoryRow {
    static readonly badgeClassName = 'github-teams-badge';

    private static readonly labelStyleAttributes = ['data-size', 'data-variant'];
    private static readonly subjectAttribute = 'data-teams-badge-subject';

    constructor(
        readonly repositoryName: string,
        private readonly visibilityLabel: Element,
    ) {}

    showTeams(teams: Team[], organization: string): void {
        const shownBadges = [
            ...(this.visibilityLabel.parentElement?.querySelectorAll(`.${RepositoryRow.badgeClassName}`) ?? []),
        ];
        const shownSubjects = shownBadges.map((badge) => badge.getAttribute(RepositoryRow.subjectAttribute));
        const subjects = teams.map((team) => this.getBadgeSubject(team, organization));

        if (shownSubjects.join('\n') === subjects.join('\n')) {
            return;
        }

        // GitHub reuses a row's elements for another repository when its list is sorted, filtered or paged.
        shownBadges.forEach((badge) => badge.remove());

        this.visibilityLabel.after(...teams.map((team) => this.createBadge(team, organization)));
    }

    private createBadge(team: Team, organization: string): HTMLAnchorElement {
        const badge = this.visibilityLabel.ownerDocument.createElement('a');

        // The visibility label's styling is GitHub's own, and differs between its two repository lists.
        badge.className = `${this.visibilityLabel.className} ${RepositoryRow.badgeClassName}`;

        RepositoryRow.labelStyleAttributes.forEach((attribute) => {
            const value = this.visibilityLabel.getAttribute(attribute);

            if (value !== null) {
                badge.setAttribute(attribute, value);
            }
        });

        badge.setAttribute(RepositoryRow.subjectAttribute, this.getBadgeSubject(team, organization));
        badge.href = team.getPathInOrganization(organization);
        badge.title = `Team: ${team.name}`;
        badge.textContent = team.name;

        return badge;
    }

    private getBadgeSubject(team: Team, organization: string): string {
        return `${organization}/${this.repositoryName}/${team.slug}`;
    }
}
