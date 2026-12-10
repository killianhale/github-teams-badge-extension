import { Team } from './Team';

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

    findTeamsForRepository(repositoryName: string): Team[] {
        return this.teamsByRepository.get(repositoryName) ?? [];
    }

    toJson(): unknown {
        return { organization: this.organization, repositories: Object.fromEntries(this.teamsByRepository) };
    }
}
