import { Team } from '../models/Team';

export class GitHubClient {
    private static readonly apiRoot = 'https://api.github.com';

    constructor(private readonly token: string) {}

    async readUserLogin(): Promise<string> {
        const response = await this.requestPage(`${GitHubClient.apiRoot}/user`, '/user');
        const { login } = Object(await response.json()) as Record<string, unknown>;

        if (typeof login !== 'string') {
            throw new TypeError('GitHub named no user for this token.');
        }

        return login;
    }

    async listTeams(organization: string): Promise<Team[]> {
        const teams = await this.readEveryPage(`/orgs/${organization}/teams`);

        return teams.map((team) => Team.fromJson(team));
    }

    async listTeamRepositoryNames(organization: string, teamSlug: string): Promise<string[]> {
        const repositories = await this.readEveryPage(`/orgs/${organization}/teams/${teamSlug}/repos`);

        return repositories.map((repository) => String((Object(repository) as Record<string, unknown>).name));
    }

    private async readEveryPage(path: string): Promise<unknown[]> {
        const entries: unknown[] = [];
        let url: string | undefined = `${GitHubClient.apiRoot}${path}?per_page=100`;

        while (url) {
            const response = await this.requestPage(url, path);

            entries.push(...((await response.json()) as unknown[]));

            url = /<([^>]+)>;\s*rel="next"/.exec(response.headers.get('link') ?? '')?.[1];
        }

        return entries;
    }

    private async requestPage(url: string, path: string): Promise<Response> {
        const response = await fetch(url, {
            headers: {
                Accept: 'application/vnd.github+json',
                Authorization: `Bearer ${this.token}`,
                'X-GitHub-Api-Version': '2022-11-28',
            },
        });

        if (!response.ok) {
            throw new Error(`GitHub answered ${response.status} for ${path}.`);
        }

        return response;
    }
}
