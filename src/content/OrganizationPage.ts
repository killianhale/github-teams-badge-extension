import { RepositoryRow } from './RepositoryRow';

export class OrganizationPage {
    private static readonly homeSortSelector = '#sort-options';

    // The home page's own filters, in the words the repositories tab's search takes for the same thing.
    private static readonly homeSortTerms: Record<string, string> = {
        name: 'sort:name-asc',
        stargazers: 'sort:stars-desc',
    };
    private static readonly homeTypeTerms: Record<string, string> = {
        public: 'visibility:public',
        private: 'visibility:private',
        source: 'fork:false mirror:false',
        fork: 'fork:true',
        archived: 'archived:true',
        mirror: 'mirror:true',
        template: 'template:true',
    };

    private static readonly repositoryListSelector =
        '[data-listview-component="items-list"], #org-repositories .repo-list';
    // GitHub puts its count in a heading whose level differs between signed-in and signed-out pages.
    private static readonly repositoryCountSelector = '[id$="-list-view-metadata"] :is(h1, h2, h3, h4) > span';
    private static readonly sortButtonSelector = '[id$="-list-view-metadata"] button[aria-label^="Sort by"]';
    // GitHub changes the level of a row's heading from one page state to another, so none is assumed.
    private static readonly repositoryLinkSelector =
        '[data-listview-item-title-container] :is(h1, h2, h3, h4, h5, h6) a, #org-repositories a[itemprop~="codeRepository"]';

    constructor(private readonly document: Document) {}

    get organization(): string | undefined {
        const segments = this.document.location.pathname.split('/').filter(Boolean);

        if (segments.length === 3 && segments[0] === 'orgs' && segments[2] === 'repositories') {
            return segments[1];
        }

        if (segments.length === 1 && this.document.querySelector('#org-repositories')) {
            return segments[0];
        }

        return undefined;
    }

    get user(): string | undefined {
        return this.document.querySelector('meta[name="user-login"]')?.getAttribute('content') || undefined;
    }

    get isRepositoriesTab(): boolean {
        return this.document.location.pathname.split('/').filter(Boolean)[0] === 'orgs';
    }

    // What the repository list is searched, narrowed and sorted by, as GitHub's repositories tab writes it.
    get repositoryListQuery(): string {
        const query = new URLSearchParams(this.document.location.search);

        if (this.isRepositoriesTab) {
            query.delete('page');

            return query.toString();
        }

        const language = query.get('language') ?? '';
        const terms = [
            query.get('q') ?? '',
            OrganizationPage.homeTypeTerms[query.get('type') ?? ''] ?? '',
            language === '' ? '' : `language:${/\s/.test(language) ? `"${language}"` : language}`,
            OrganizationPage.homeSortTerms[query.get('sort') ?? ''] ?? '',
        ].filter((term) => term !== '');

        return terms.length === 0 ? '' : new URLSearchParams({ q: terms.join(' ') }).toString();
    }

    findRepositoryCount(): Element | null {
        return this.document.querySelector(OrganizationPage.repositoryCountSelector);
    }

    findSortControl(): Element | null {
        return (
            this.document.querySelector(OrganizationPage.sortButtonSelector)?.parentElement ??
            this.document.querySelector(OrganizationPage.homeSortSelector)
        );
    }

    findRepositoryList(): Element | null {
        return this.document.querySelector(OrganizationPage.repositoryListSelector);
    }

    listRepositoryRows(): RepositoryRow[] {
        const links = this.document.querySelectorAll<HTMLAnchorElement>(OrganizationPage.repositoryLinkSelector);

        return [...links].flatMap((link) => {
            const repositoryName = link.getAttribute('href')?.split('/').filter(Boolean).pop();
            const visibilityLabel = this.findVisibilityLabel(link);

            return repositoryName && visibilityLabel ? [new RepositoryRow(repositoryName, visibilityLabel)] : [];
        });
    }

    private findVisibilityLabel(link: HTMLAnchorElement): Element | null {
        const titleContainer = link.closest('[data-listview-item-title-container]');

        return titleContainer
            ? titleContainer.querySelector('[data-listview-item-visibility-label]')
            : (link.parentElement?.querySelector('.Label') ?? null);
    }
}
