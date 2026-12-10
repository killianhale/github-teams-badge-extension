import { TeamDirectory } from '../models/TeamDirectory';

export class TeamDirectoryStore {
    constructor(private readonly lifetimeInMilliseconds: number) {}

    async readForUser(user: string, organization: string): Promise<TeamDirectory | undefined> {
        const key = this.getKey(user, organization);
        const { savedAt, directory } = Object((await chrome.storage.local.get(key))[key]) as Record<string, unknown>;

        if (typeof savedAt !== 'number' || Date.now() - savedAt > this.lifetimeInMilliseconds) {
            return undefined;
        }

        return TeamDirectory.fromJson(directory);
    }

    async saveForUser(user: string, directory: TeamDirectory): Promise<void> {
        await chrome.storage.local.set({
            [this.getKey(user, directory.organization)]: { savedAt: Date.now(), directory: directory.toJson() },
        });
    }

    // Each user sees only the teams visible to them, so one user's directory is never another's.
    private getKey(user: string, organization: string): string {
        return `teamDirectory:${user.toLowerCase()}:${organization.toLowerCase()}`;
    }
}
