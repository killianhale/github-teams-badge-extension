import { GitHubClient } from '../github/GitHubClient';
import { UserTokenStore } from '../stores/UserTokenStore';

export class UserTokenForm {
    constructor(
        private readonly document: Document,
        private readonly tokenStore: UserTokenStore,
    ) {}

    async show(): Promise<void> {
        await this.showSavedUsers();

        this.document.querySelector('#token-form')?.addEventListener('submit', (event) => {
            event.preventDefault();

            void this.saveTokenForItsUser();
        });
    }

    private get tokenInput(): HTMLInputElement {
        return this.document.querySelector('#token') as HTMLInputElement;
    }

    private async saveTokenForItsUser(): Promise<void> {
        const token = this.tokenInput.value.trim();
        let user: string;

        try {
            user = await new GitHubClient(token).readUserLogin();
        } catch (error) {
            this.showStatus(error instanceof Error ? error.message : String(error));

            return;
        }

        await this.tokenStore.saveTokenForUser(user, token);

        this.tokenInput.value = '';

        await this.showSavedUsers();

        this.showStatus(`Saved the token for ${user}. Reload any open GitHub tabs to see the badges.`);
    }

    private async showSavedUsers(): Promise<void> {
        const users = await this.tokenStore.listUsers();

        (this.document.querySelector('#saved-users') as HTMLElement).replaceChildren(
            ...users.map((user) => this.createSavedUser(user)),
        );
    }

    private async removeUser(user: string): Promise<void> {
        await this.tokenStore.removeUser(user);
        await this.showSavedUsers();

        this.showStatus(`Removed ${user}.`);
    }

    private createSavedUser(user: string): HTMLLIElement {
        const savedUser = this.document.createElement('li');
        const userName = this.document.createElement('span');
        const removeButton = this.document.createElement('button');

        userName.className = 'saved-user-name';
        userName.append(this.createIcon('fa-user'), user);

        removeButton.type = 'button';
        removeButton.className = 'button button-danger';
        removeButton.setAttribute('aria-label', `Remove ${user}`);
        removeButton.append(this.createIcon('fa-trash'), ' Remove');
        removeButton.addEventListener('click', () => void this.removeUser(user));

        savedUser.append(userName, removeButton);

        return savedUser;
    }

    private createIcon(iconClassName: string): HTMLElement {
        const icon = this.document.createElement('i');

        icon.className = `fa-solid ${iconClassName}`;
        icon.setAttribute('aria-hidden', 'true');

        return icon;
    }

    private showStatus(status: string): void {
        (this.document.querySelector('#status') as HTMLElement).textContent = status;
    }
}
