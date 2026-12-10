export class ChromeWebStore {
    private static readonly apiRoot = 'https://chromewebstore.googleapis.com';
    private static readonly uploadPollDelayInMilliseconds = 5_000;
    private static readonly uploadPollLimit = 60;
    private static readonly settingNames = [
        'CHROME_WEB_STORE_PUBLISHER_ID',
        'CHROME_WEB_STORE_EXTENSION_ID',
        'CHROME_WEB_STORE_ACCESS_TOKEN',
    ];

    private constructor(
        private readonly itemName: string,
        private readonly accessToken: string,
    ) {}

    static fromEnvironment(environment: Record<string, string | undefined>): ChromeWebStore {
        const missingNames = ChromeWebStore.settingNames.filter((name) => !environment[name]);

        if (missingNames.length > 0) {
            throw new Error(`The Chrome Web Store needs ${missingNames.join(', ')} set.`);
        }

        return new ChromeWebStore(
            `publishers/${environment.CHROME_WEB_STORE_PUBLISHER_ID}/items/${environment.CHROME_WEB_STORE_EXTENSION_ID}`,
            String(environment.CHROME_WEB_STORE_ACCESS_TOKEN),
        );
    }

    async uploadPackage(packageContents: Blob): Promise<void> {
        const upload = await this.request(`${ChromeWebStore.apiRoot}/upload/v2/${this.itemName}:upload`, {
            method: 'POST',
            body: packageContents,
        });
        let uploadState = upload.uploadState;

        for (let poll = 0; uploadState === 'IN_PROGRESS' && poll < ChromeWebStore.uploadPollLimit; poll++) {
            await new Promise((resolve) => setTimeout(resolve, ChromeWebStore.uploadPollDelayInMilliseconds));

            const status = await this.request(`${ChromeWebStore.apiRoot}/v2/${this.itemName}:fetchStatus`, {
                method: 'GET',
            });

            uploadState = status.lastAsyncUploadState;
        }

        if (uploadState !== 'SUCCEEDED') {
            throw new Error(`The Chrome Web Store left the upload as ${String(uploadState)}.`);
        }
    }

    async submitForReview(): Promise<void> {
        await this.request(`${ChromeWebStore.apiRoot}/v2/${this.itemName}:publish`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: '{}',
        });
    }

    private async request(url: string, request: RequestInit): Promise<Record<string, unknown>> {
        const response = await fetch(url, {
            ...request,
            headers: { ...request.headers, Authorization: `Bearer ${this.accessToken}` },
        });

        if (!response.ok) {
            throw new Error(`The Chrome Web Store answered ${response.status}: ${await response.text()}`);
        }

        return Object(await response.json()) as Record<string, unknown>;
    }
}
