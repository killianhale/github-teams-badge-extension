import { GitHubClient } from '../github/GitHubClient';
import { TeamDirectoryLoader } from '../github/TeamDirectoryLoader';
import { TeamDirectory } from '../models/TeamDirectory';
import { TeamDirectoryStore } from '../stores/TeamDirectoryStore';
import { UserTokenStore } from '../stores/UserTokenStore';

export class TeamDirectoryResponder {
    constructor(
        private readonly tokenStore: UserTokenStore,
        private readonly directoryStore: TeamDirectoryStore,
    ) {}

    async respondToRequest(request: unknown): Promise<unknown> {
        const { organization, user } = Object(request) as Record<string, unknown>;

        if (typeof organization !== 'string' || typeof user !== 'string') {
            return { problem: 'The request names no organization or no user.' };
        }

        try {
            return { directory: (await this.loadDirectory(user, organization)).toJson() };
        } catch (error) {
            return { problem: error instanceof Error ? error.message : String(error) };
        }
    }

    private async loadDirectory(user: string, organization: string): Promise<TeamDirectory> {
        const storedDirectory = await this.directoryStore.readForUser(user, organization);

        if (storedDirectory) {
            return storedDirectory;
        }

        const token = await this.tokenStore.readTokenForUser(user);

        if (!token) {
            throw new Error(`No GitHub token is saved for ${user}. Add one in the extension options.`);
        }

        const directory = await new TeamDirectoryLoader(new GitHubClient(token)).loadForOrganization(organization);

        await this.directoryStore.saveForUser(user, directory);

        return directory;
    }
}
