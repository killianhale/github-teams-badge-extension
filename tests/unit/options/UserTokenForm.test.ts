// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GitHubClient } from '../../../src/github/GitHubClient';
import { UserTokenForm } from '../../../src/options/UserTokenForm';
import { UserTokenStore } from '../../../src/stores/UserTokenStore';

vi.mock('../../../src/github/GitHubClient');
vi.mock('../../../src/stores/UserTokenStore');

describe('UserTokenForm', () => {
    const tokenStore = vi.mocked(new UserTokenStore());
    const readUserLogin = vi.mocked(GitHubClient.prototype.readUserLogin);
    const findTokenInput = () => document.querySelector('#token') as HTMLInputElement;
    const readStatus = () => document.querySelector('#status')?.textContent;
    const readSavedUsers = () =>
        [...document.querySelectorAll('#saved-users li')].map((entry) => entry.firstChild?.textContent?.trim());
    const submitToken = (token: string) => {
        const submission = new Event('submit', { cancelable: true });

        findTokenInput().value = token;
        document.querySelector('#token-form')?.dispatchEvent(submission);

        return submission;
    };

    beforeEach(async () => {
        vi.clearAllMocks();
        tokenStore.listUsers.mockResolvedValue(['ada']);
        tokenStore.saveTokenForUser.mockResolvedValue();
        tokenStore.removeUser.mockResolvedValue();
        readUserLogin.mockResolvedValue('zed');
        document.body.innerHTML = `
            <ul id="saved-users"></ul>
            <form id="token-form"><input id="token" /></form>
            <p id="status"></p>`;

        await new UserTokenForm(document, tokenStore).show();
    });

    it('shows the users that already have a token', () => {
        expect(readSavedUsers()).toEqual(['ada']);
    });

    it('saves the token under the user GitHub says it belongs to, without leaving the page', async () => {
        tokenStore.listUsers.mockResolvedValue(['ada', 'zed']);

        const submission = submitToken(' secret ');

        await vi.waitFor(() =>
            expect(readStatus()).toBe('Saved the token for zed. Reload any open GitHub tabs to see the badges.'),
        );
        expect(submission.defaultPrevented).toBe(true);
        expect(GitHubClient).toHaveBeenCalledExactlyOnceWith('secret');
        expect(tokenStore.saveTokenForUser).toHaveBeenCalledExactlyOnceWith('zed', 'secret');
        expect(findTokenInput().value).toBe('');
        expect(readSavedUsers()).toEqual(['ada', 'zed']);
    });

    it.each([
        [new Error('GitHub answered 401 for /user.'), 'GitHub answered 401 for /user.'],
        ['offline', 'offline'],
    ])('shows the problem and saves nothing when GitHub rejects with %j', async (rejection, problem) => {
        readUserLogin.mockRejectedValue(rejection);

        submitToken('expired');

        await vi.waitFor(() => expect(readStatus()).toBe(problem));
        expect(tokenStore.saveTokenForUser).not.toHaveBeenCalled();
        expect(findTokenInput().value).toBe('expired');
    });

    it('marks each saved user and its remove button with an icon hidden from screen readers', () => {
        const icons = [...document.querySelectorAll('#saved-users li i')];

        expect(icons.map((icon) => icon.className)).toEqual(['fa-solid fa-user', 'fa-solid fa-trash']);
        expect(icons.every((icon) => icon.getAttribute('aria-hidden') === 'true')).toBe(true);
        expect(document.querySelector('#saved-users button')?.textContent).toBe(' Remove');
    });

    it('removes a user from its button, and lists what is left', async () => {
        tokenStore.listUsers.mockResolvedValue([]);

        (document.querySelector('button[aria-label="Remove ada"]') as HTMLButtonElement).click();

        await vi.waitFor(() => expect(readStatus()).toBe('Removed ada.'));
        expect(tokenStore.removeUser).toHaveBeenCalledExactlyOnceWith('ada');
        expect(readSavedUsers()).toEqual([]);
    });
});
