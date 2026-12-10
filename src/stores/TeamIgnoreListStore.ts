import { TeamIgnoreList } from '../models/TeamIgnoreList';

export class TeamIgnoreListStore {
    private static readonly key = 'ignoredTeams';

    async readIgnoreList(): Promise<TeamIgnoreList> {
        const entries: unknown = (await chrome.storage.local.get(TeamIgnoreListStore.key))[TeamIgnoreListStore.key];

        return new TeamIgnoreList(Array.isArray(entries) ? entries.filter((entry) => typeof entry === 'string') : []);
    }

    async saveIgnoreList(ignoreList: TeamIgnoreList): Promise<void> {
        await chrome.storage.local.set({ [TeamIgnoreListStore.key]: ignoreList.entries });
    }
}
