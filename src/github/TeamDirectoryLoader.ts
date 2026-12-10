import { Team } from '../models/Team';
import { TeamDirectory } from '../models/TeamDirectory';
import { GitHubClient } from './GitHubClient';

export class TeamDirectoryLoader {
    constructor(private readonly client: GitHubClient) {}

    async loadForOrganization(organization: string): Promise<TeamDirectory> {
        const teams = await this.client.listTeams(organization);
        const repositoryNamesByTeam = await Promise.all(
            teams.map((team) => this.client.listTeamRepositoryNames(organization, team.slug)),
        );
        const teamsByRepository = new Map<string, Team[]>();

        teams.forEach((team, index) => {
            repositoryNamesByTeam[index].forEach((repositoryName) => {
                teamsByRepository.set(repositoryName, [...(teamsByRepository.get(repositoryName) ?? []), team]);
            });
        });

        return new TeamDirectory(organization, teamsByRepository);
    }
}
