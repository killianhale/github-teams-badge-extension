import { afterEach, describe, expect, it, vi } from 'vitest';

import { TeamDirectoryResponder } from '../../../src/background/TeamDirectoryResponder';

vi.mock('../../../src/background/TeamDirectoryResponder');

describe('the background entry point', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('answers messages through the responder, and opens the options on install and on a click', async () => {
        const onMessage = { addListener: vi.fn() };
        const onInstalled = { addListener: vi.fn() };
        const onClicked = { addListener: vi.fn() };
        const openOptionsPage = vi.fn(() => Promise.resolve());
        const sendResponse = vi.fn();

        vi.stubGlobal('chrome', { runtime: { onMessage, onInstalled, openOptionsPage }, action: { onClicked } });
        vi.mocked(TeamDirectoryResponder.prototype.respondToRequest).mockResolvedValue({ directory: {} });

        await import('../../../src/background/main');

        const [listener] = onMessage.addListener.mock.calls[0] as [
            (request: unknown, sender: unknown, sendResponse: (response: unknown) => void) => boolean,
        ];

        expect(listener({ organization: 'acme' }, {}, sendResponse)).toBe(true);
        await vi.waitFor(() => expect(sendResponse).toHaveBeenCalledExactlyOnceWith({ directory: {} }));
        expect(TeamDirectoryResponder.prototype.respondToRequest).toHaveBeenCalledExactlyOnceWith({
            organization: 'acme',
        });

        (onInstalled.addListener.mock.calls[0] as [() => void])[0]();
        (onClicked.addListener.mock.calls[0] as [() => void])[0]();

        expect(openOptionsPage).toHaveBeenCalledTimes(2);
    });
});
