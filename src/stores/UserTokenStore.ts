export class UserTokenStore {
    private static readonly key = 'userTokens';

    async listUsers(): Promise<string[]> {
        const users = Object.keys(await this.readTokensByUser());

        return users.sort((first, second) => first.localeCompare(second));
    }

    async readTokenForUser(user: string): Promise<string | undefined> {
        const tokensByUser = await this.readTokensByUser();
        const savedUser = this.findSavedUser(tokensByUser, user);

        return savedUser === undefined ? undefined : tokensByUser[savedUser];
    }

    async saveTokenForUser(user: string, token: string): Promise<void> {
        const tokensByUser = await this.readTokensByUser();

        tokensByUser[this.findSavedUser(tokensByUser, user) ?? user] = token.trim();

        await chrome.storage.local.set({ [UserTokenStore.key]: tokensByUser });
    }

    async removeUser(user: string): Promise<void> {
        const tokensByUser = await this.readTokensByUser();
        const savedUser = this.findSavedUser(tokensByUser, user);

        if (savedUser !== undefined) {
            delete tokensByUser[savedUser];
        }

        await chrome.storage.local.set({ [UserTokenStore.key]: tokensByUser });
    }

    // GitHub treats a login as case-insensitive, and the page and the API may spell it either way.
    private findSavedUser(tokensByUser: Record<string, string>, user: string): string | undefined {
        return Object.keys(tokensByUser).find((savedUser) => savedUser.toLowerCase() === user.toLowerCase());
    }

    private async readTokensByUser(): Promise<Record<string, string>> {
        const key = UserTokenStore.key;
        const stored = Object((await chrome.storage.local.get(key))[key]) as Record<string, unknown>;
        const tokensByUser: Record<string, string> = {};

        Object.entries(stored).forEach(([user, token]) => {
            if (typeof token === 'string' && token !== '') {
                tokensByUser[user] = token;
            }
        });

        return tokensByUser;
    }
}
