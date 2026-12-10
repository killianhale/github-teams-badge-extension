// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TeamIgnoreList } from '../../../src/models/TeamIgnoreList';
import { IgnoreListForm } from '../../../src/options/IgnoreListForm';
import { TeamIgnoreListStore } from '../../../src/stores/TeamIgnoreListStore';

vi.mock('../../../src/stores/TeamIgnoreListStore');

describe('IgnoreListForm', () => {
    const ignoreListStore = vi.mocked(new TeamIgnoreListStore());
    const findIgnoredTeamsInput = () => document.querySelector('#ignored-teams') as HTMLTextAreaElement;

    beforeEach(() => {
        vi.clearAllMocks();
        ignoreListStore.readIgnoreList.mockResolvedValue(new TeamIgnoreList(['Everyone', 'design']));
        ignoreListStore.saveIgnoreList.mockResolvedValue();
        document.body.innerHTML =
            '<form id="ignore-list-form"><textarea id="ignored-teams"></textarea></form><p id="ignore-list-status"></p>';
    });

    it('shows the saved list, one team per line', async () => {
        await new IgnoreListForm(document, ignoreListStore).show();

        expect(findIgnoredTeamsInput().value).toBe('Everyone\ndesign');
    });

    it('saves what was typed on submit, without leaving the page, and says so', async () => {
        await new IgnoreListForm(document, ignoreListStore).show();

        const submission = new Event('submit', { cancelable: true });

        findIgnoredTeamsInput().value = 'Everyone\n\n platform \n';
        document.querySelector('#ignore-list-form')?.dispatchEvent(submission);

        await vi.waitFor(() =>
            expect(document.querySelector('#ignore-list-status')?.textContent).toBe(
                'Saved. Reload any open GitHub tabs to apply it.',
            ),
        );
        expect(submission.defaultPrevented).toBe(true);
        expect(ignoreListStore.saveIgnoreList).toHaveBeenCalledExactlyOnceWith(
            new TeamIgnoreList(['Everyone', 'platform']),
        );
    });
});
