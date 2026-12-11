import { Team } from './Team';
import { TeamIgnoreList } from './TeamIgnoreList';

export class TeamDirectory {
    constructor(
        readonly organization: string,
        private readonly teamsByRepository: Map<string, Team[]>,
    ) {}

    static fromJson(value: unknown): TeamDirectory {
        const { organization, repositories } = Object(value) as Record<string, unknown>;

        if (typeof organization !== 'string') {
            throw new TypeError('A team directory needs its organization.');
        }

        const teamsByRepository = new Map<string, Team[]>();

        Object.entries(Object(repositories) as Record<string, unknown[]>).forEach(([repositoryName, teams]) => {
            teamsByRepository.set(
                repositoryName,
                teams.map((team) => Team.fromJson(team)),
            );
        });

        return new TeamDirectory(organization, teamsByRepository);
    }

    excludeTeams(ignoreList: TeamIgnoreList): TeamDirectory {
        const teamsByRepository = new Map<string, Team[]>();

        this.teamsByRepository.forEach((teams, repositoryName) => {
            const keptTeams = teams.filter((team) => !ignoreList.ignores(team));

            if (keptTeams.length > 0) {
                teamsByRepository.set(repositoryName, keptTeams);
            }
        });

        return new TeamDirectory(this.organization, teamsByRepository);
    }

    findTeamsForRepository(repositoryName: string): Team[] {
        return this.teamsByRepository.get(repositoryName) ?? [];
    }

    listTeams(): Team[] {
        const teamsBySlug = new Map<string, Team>();

        this.teamsByRepository.forEach((teams) => teams.forEach((team) => teamsBySlug.set(team.slug, team)));

        return [...teamsBySlug.values()].sort((first, second) => first.name.localeCompare(second.name));
    }

    listRepositories(): string[] {
        return [...this.teamsByRepository.keys()].sort((first, second) => first.localeCompare(second));
    }

    toJson(): unknown {
        return { organization: this.organization, repositories: Object.fromEntries(this.teamsByRepository) };
    }
}
