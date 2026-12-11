import { describe, expect, it, vi } from 'vitest';

import { GitHubClient } from '../../../src/github/GitHubClient';
import { TeamDirectoryLoader } from '../../../src/github/TeamDirectoryLoader';
import { Team } from '../../../src/models/Team';

describe('TeamDirectoryLoader', () => {
    it('gathers each repository’s teams from every team’s repositories', async () => {
        const platform = new Team('Platform', 'platform');
        const design = new Team('Design', 'design');
        const repositoryNamesByTeam: Record<string, string[]> = { platform: ['site', 'api'], design: ['site'] };
        const client = new GitHubClient('secret');

        vi.spyOn(client, 'listTeams').mockResolvedValue([platform, design]);
        vi.spyOn(client, 'listTeamRepositoryNames').mockImplementation((_, teamSlug) =>
            Promise.resolve(repositoryNamesByTeam[teamSlug]),
        );

        const directory = await new TeamDirectoryLoader(client).loadForOrganization('acme');

        expect(client.listTeams).toHaveBeenCalledExactlyOnceWith('acme');
        expect(client.listTeamRepositoryNames).toHaveBeenCalledWith('acme', 'platform');
        expect(client.listTeamRepositoryNames).toHaveBeenCalledWith('acme', 'design');
        expect(directory.organization).toBe('acme');
        expect(directory.findTeamsForRepository('site')).toEqual([platform, design]);
        expect(directory.findTeamsForRepository('api')).toEqual([platform]);
        expect(directory.listRepositories()).toEqual(['api', 'site']);
    });
});
