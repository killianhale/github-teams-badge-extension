export class OrganizationRepositoryLister {
    private readonly listingsByAddress = new Map<string, Promise<string[] | undefined>>();

    listForOrganization(organization: string, listQuery: string): Promise<string[] | undefined> {
        const address = `/orgs/${organization}/repositories?${listQuery}`;
        const listing =
            this.listingsByAddress.get(address) ??
            this.readEveryPage(address).catch((error: unknown) => {
                this.listingsByAddress.delete(address);

                console.warn(`Teams Badge for GitHub: ${error instanceof Error ? error.message : String(error)}`);

                return undefined;
            });

        this.listingsByAddress.set(address, listing);

        return listing;
    }

    private async readEveryPage(address: string): Promise<string[]> {
        const firstPage = await this.readPage(address, 1);
        const pageCount = typeof firstPage.pageCount === 'number' ? firstPage.pageCount : 1;
        const laterPages = await Promise.all(
            Array.from({ length: Math.max(pageCount - 1, 0) }, (_, index) => this.readPage(address, index + 2)),
        );

        return [firstPage, ...laterPages].flatMap((page) =>
            (Array.isArray(page.repositories) ? page.repositories : []).map((repository: unknown) =>
                String((Object(repository) as Record<string, unknown>).name),
            ),
        );
    }

    // GitHub's own repository list answers its page with this JSON, for whoever is signed in.
    private async readPage(address: string, page: number): Promise<Record<string, unknown>> {
        const response = await fetch(`${address}&page=${page}`, {
            headers: {
                Accept: 'application/json',
                'GitHub-Verified-Fetch': 'true',
                'X-Requested-With': 'XMLHttpRequest',
            },
        });

        if (!response.ok) {
            throw new Error(`GitHub answered ${response.status} for ${address}.`);
        }

        const { payload } = Object(await response.json()) as Record<string, unknown>;

        return Object((Object(payload) as Record<string, unknown>).orgReposPageRoute) as Record<string, unknown>;
    }
}
