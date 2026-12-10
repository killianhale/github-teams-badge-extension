import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ChromeWebStore } from '../../../src/publishing/ChromeWebStore';

describe('ChromeWebStore', () => {
    const environment = {
        CHROME_WEB_STORE_PUBLISHER_ID: 'publisher',
        CHROME_WEB_STORE_EXTENSION_ID: 'extension',
        CHROME_WEB_STORE_ACCESS_TOKEN: 'access',
    };
    const itemUrl = 'https://chromewebstore.googleapis.com/v2/publishers/publisher/items/extension';
    const uploadUrl = 'https://chromewebstore.googleapis.com/upload/v2/publishers/publisher/items/extension:upload';
    const headers = { Authorization: 'Bearer access' };
    const packageContents = new Blob(['zip']);
    const fetchMock = vi.fn<typeof fetch>();
    const answerWith = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
    beforeEach(() => {
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.useRealTimers();
        fetchMock.mockReset();
    });

    it('names every setting it is missing', () => {
        expect(() =>
            ChromeWebStore.fromEnvironment({
                ...environment,
                CHROME_WEB_STORE_PUBLISHER_ID: '',
                CHROME_WEB_STORE_ACCESS_TOKEN: undefined,
            }),
        ).toThrow('The Chrome Web Store needs CHROME_WEB_STORE_PUBLISHER_ID, CHROME_WEB_STORE_ACCESS_TOKEN set.');
    });

    it('uploads the package to the item, with the access token it was given', async () => {
        const store = ChromeWebStore.fromEnvironment(environment);

        fetchMock.mockResolvedValueOnce(answerWith({ uploadState: 'SUCCEEDED' }));

        await store.uploadPackage(packageContents);

        expect(fetchMock).toHaveBeenLastCalledWith(uploadUrl, { method: 'POST', body: packageContents, headers });
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('waits on an upload still in progress until the store says it succeeded', async () => {
        vi.useFakeTimers();

        const store = ChromeWebStore.fromEnvironment(environment);

        fetchMock
            .mockResolvedValueOnce(answerWith({ uploadState: 'IN_PROGRESS' }))
            .mockResolvedValueOnce(answerWith({ lastAsyncUploadState: 'IN_PROGRESS' }))
            .mockResolvedValueOnce(answerWith({ lastAsyncUploadState: 'SUCCEEDED' }));

        const upload = store.uploadPackage(packageContents);

        await vi.advanceTimersByTimeAsync(4_999);

        expect(fetchMock).toHaveBeenCalledTimes(1);

        await vi.advanceTimersByTimeAsync(5_001);
        await upload;

        expect(fetchMock).toHaveBeenLastCalledWith(`${itemUrl}:fetchStatus`, { method: 'GET', headers });
        expect(fetchMock).toHaveBeenCalledTimes(3);
    });

    it.each(['FAILED', 'NOT_FOUND', undefined])('reports an upload the store leaves as %s', async (uploadState) => {
        const store = ChromeWebStore.fromEnvironment(environment);

        fetchMock.mockResolvedValueOnce(answerWith({ uploadState }));

        await expect(store.uploadPackage(packageContents)).rejects.toThrow(
            `The Chrome Web Store left the upload as ${String(uploadState)}.`,
        );
    });

    it('gives up on an upload that never leaves in progress', async () => {
        vi.useFakeTimers();

        const store = ChromeWebStore.fromEnvironment(environment);

        fetchMock.mockImplementation(() =>
            Promise.resolve(answerWith({ uploadState: 'IN_PROGRESS', lastAsyncUploadState: 'IN_PROGRESS' })),
        );

        const upload = expect(store.uploadPackage(packageContents)).rejects.toThrow(
            'The Chrome Web Store left the upload as IN_PROGRESS.',
        );

        await vi.advanceTimersByTimeAsync(60 * 5_000);
        await upload;

        expect(fetchMock).toHaveBeenCalledTimes(61);
    });

    it('submits the item for review', async () => {
        const store = ChromeWebStore.fromEnvironment(environment);

        fetchMock.mockResolvedValueOnce(answerWith({ state: 'PENDING_REVIEW' }));

        await store.submitForReview();

        expect(fetchMock).toHaveBeenLastCalledWith(`${itemUrl}:publish`, {
            method: 'POST',
            body: '{}',
            headers: { 'Content-Type': 'application/json', ...headers },
        });
    });

    it('reports what the store refuses, with its reason', async () => {
        const store = ChromeWebStore.fromEnvironment(environment);

        fetchMock.mockResolvedValueOnce(new Response('version already exists', { status: 400 }));

        await expect(store.submitForReview()).rejects.toThrow(
            'The Chrome Web Store answered 400: version already exists',
        );
    });
});
