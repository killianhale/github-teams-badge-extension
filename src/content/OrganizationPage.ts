import { RepositoryRow } from './RepositoryRow';

export class OrganizationPage {
    private static readonly repositoryLinkSelector =
        '[data-listview-item-title-container] h3 a, #org-repositories a[itemprop~="codeRepository"]';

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
