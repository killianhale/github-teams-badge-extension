import { TeamDirectory } from '../models/TeamDirectory';
import { OrganizationPage } from './OrganizationPage';

export class TeamFilter {
    static readonly className = 'github-teams-filter';

    private static readonly hiddenAttribute = 'data-teams-filter-hidden';
    private static readonly noTeamValue = '';
    private static readonly svgNamespace = 'http://www.w3.org/2000/svg';

    private readonly selectedValues = new Set<string>();
    private readonly results: HTMLElement;
    private readonly count: HTMLElement;

    private menu: HTMLDetailsElement | undefined;
    private shownSignature = '';
    private directory: TeamDirectory | undefined;
    private page: OrganizationPage | undefined;
    private listedRepositoryNames: string[] | undefined;

    constructor(private readonly document: Document) {
        this.results = this.document.createElement('div');
        this.results.className = `${TeamFilter.className}-results`;

        this.count = this.document.createElement('span');
        this.count.className = `${TeamFilter.className}-count`;

        this.document.addEventListener('click', (event) => {
            if (!(event.target instanceof Node) || !this.menu?.contains(event.target)) {
                this.closeMenu();
            }
        });

        this.document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') {
                this.closeMenu();
            }
        });
    }

    get isFiltering(): boolean {
        return this.selectedValues.size > 0;
    }

    show(directory: TeamDirectory, page: OrganizationPage, listedRepositoryNames: string[] | undefined): void {
        const teams = directory.listTeams();
        const layout = page.isRepositoriesTab ? 'tab' : 'home';
        const signature = [directory.organization, layout, ...teams.map((team) => `${team.slug}:${team.name}`)].join(
            '\n',
        );

        if (!this.menu || this.shownSignature !== signature) {
            const knownValues = new Set([TeamFilter.noTeamValue, ...teams.map((team) => team.slug)]);

            if (!this.shownSignature.startsWith(`${directory.organization}\n`)) {
                this.selectedValues.clear();
            }

            this.selectedValues.forEach((value) => {
                if (!knownValues.has(value)) {
                    this.selectedValues.delete(value);
                }
            });

            this.menu?.remove();
            this.menu = this.createMenu(directory, page.isRepositoriesTab);
            this.shownSignature = signature;
        }

        this.directory = directory;
        this.page = page;
        this.listedRepositoryNames = listedRepositoryNames;

        this.showSelection();
    }

    restoreSelection(): void {
        if (this.isFiltering && this.page?.organization === this.directory?.organization) {
            this.showSelection();
        }
    }

    private closeMenu(): void {
        if (this.menu?.open) {
            this.menu.open = false;
        }
    }

    // Each of GitHub's two repository lists has its own look for the control beside it, which the menu takes on.
    private createMenu(directory: TeamDirectory, isForRepositoriesTab: boolean): HTMLDetailsElement {
        const menu = this.document.createElement('details');
        const summary = this.document.createElement('summary');
        const options = this.document.createElement('div');
        const label = this.document.createElement('span');

        options.className = `${TeamFilter.className}-options`;

        if (isForRepositoriesTab) {
            menu.className = `${TeamFilter.className}-menu ${TeamFilter.className}-menu-toolbar`;
            summary.append(this.createIcon(), label);
        } else {
            const caret = this.document.createElement('span');

            // The margins are the ones GitHub's Language menu has, which leave its own gap on both sides.
            menu.className = `${TeamFilter.className}-menu details-reset position-relative mt-1 mt-lg-0 ml-1 mr-md-2`;
            summary.className = 'btn';
            caret.className = 'dropdown-caret';
            summary.append(label, ' ', caret);
        }

        options.append(
            this.createOption(TeamFilter.noTeamValue, 'No team'),
            ...directory.listTeams().map((team) => this.createOption(team.slug, team.name)),
        );
        menu.append(summary, options);

        return menu;
    }

    private createIcon(): SVGElement {
        const icon = this.document.createElementNS(TeamFilter.svgNamespace, 'svg');
        const shapes = [
            ['circle', { cx: '5.5', cy: '4.5', r: '2.75' }],
            ['path', { d: 'M0.5 14a5 5 0 0 1 10 0z' }],
            ['circle', { cx: '12', cy: '5.5', r: '2' }],
            ['path', { d: 'M11.6 14h3.9a3.6 3.6 0 0 0-5.2-3.3A6 6 0 0 1 11.6 14z' }],
        ] as const;

        icon.setAttribute('viewBox', '0 0 16 16');
        icon.setAttribute('width', '16');
        icon.setAttribute('height', '16');
        icon.setAttribute('fill', 'currentColor');
        icon.setAttribute('aria-hidden', 'true');

        shapes.forEach(([name, attributes]) => {
            const shape = this.document.createElementNS(TeamFilter.svgNamespace, name);

            Object.entries(attributes).forEach(([attribute, value]) => shape.setAttribute(attribute, value));
            icon.append(shape);
        });

        return icon;
    }

    private createOption(value: string, label: string): HTMLLabelElement {
        const option = this.document.createElement('label');
        const checkbox = this.document.createElement('input');

        checkbox.type = 'checkbox';
        checkbox.value = value;
        checkbox.checked = this.selectedValues.has(value);

        checkbox.addEventListener('change', () => {
            if (checkbox.checked) {
                this.selectedValues.add(value);
            } else {
                this.selectedValues.delete(value);
            }

            this.showSelection();
        });

        option.append(checkbox, ` ${label}`);

        return option;
    }

    private showSelection(): void {
        const repositoryList = this.page?.findRepositoryList();

        if (!this.directory || !this.page || !this.menu || !repositoryList) {
            return;
        }

        const directory = this.directory;
        const gitHubCount = this.page.findRepositoryCount();
        const candidateNames = this.listedRepositoryNames ?? directory.listRepositories();
        const shownNames = candidateNames.filter((repositoryName) => this.selects(directory, repositoryName));
        const label = this.menu.querySelector('summary span:not(.dropdown-caret)') as HTMLElement;
        const labelText = this.isFiltering ? `Teams · ${this.selectedValues.size}` : 'Teams';
        const countText = this.isFiltering ? `${shownNames.length}/${candidateNames.length} repositories shown` : '';
        const resultsSignature = this.isFiltering ? `${directory.organization}\n${shownNames.join('\n')}` : '';

        this.placeElements(repositoryList, gitHubCount);

        [repositoryList, gitHubCount].forEach((gitHubElement) => {
            if (gitHubElement && gitHubElement.hasAttribute(TeamFilter.hiddenAttribute) !== this.isFiltering) {
                gitHubElement.toggleAttribute(TeamFilter.hiddenAttribute, this.isFiltering);
            }
        });

        if (label.textContent !== labelText) {
            label.textContent = labelText;
        }

        if (this.count.textContent !== countText) {
            this.count.textContent = countText;
        }

        if (this.results.dataset.signature !== resultsSignature) {
            this.results.dataset.signature = resultsSignature;
            this.results.replaceChildren(...this.createResults(directory, this.isFiltering ? shownNames : []));
        }
    }

    // GitHub rebuilds its list, then its header a moment later, so each piece is put back where it belongs
    // once that place exists. Put anywhere else while it waits, the menu would jump.
    private placeElements(repositoryList: Element, gitHubCount: Element | null): void {
        const sortControl = this.page?.findSortControl();
        const hasOwnCount = !gitHubCount && !this.page?.isRepositoriesTab;

        if (this.results.nextElementSibling !== repositoryList) {
            repositoryList.before(this.results);
        }

        if (gitHubCount && this.count.previousElementSibling !== gitHubCount) {
            gitHubCount.after(this.count);
        }

        if (hasOwnCount && this.count.nextElementSibling !== this.results) {
            this.results.before(this.count);
        }

        if (sortControl && this.menu && this.menu.nextElementSibling !== sortControl) {
            sortControl.before(this.menu);
        }
    }

    private selects(directory: TeamDirectory, repositoryName: string): boolean {
        const teams = directory.findTeamsForRepository(repositoryName);

        return teams.length === 0
            ? this.selectedValues.has(TeamFilter.noTeamValue)
            : teams.some((team) => this.selectedValues.has(team.slug));
    }

    private createResults(directory: TeamDirectory, repositoryNames: string[]): HTMLElement[] {
        if (repositoryNames.length === 0) {
            return [];
        }

        const list = this.document.createElement('ul');

        list.append(...repositoryNames.map((repositoryName) => this.createResult(directory, repositoryName)));

        return [list];
    }

    private createResult(directory: TeamDirectory, repositoryName: string): HTMLLIElement {
        const result = this.document.createElement('li');
        const link = this.document.createElement('a');
        const teams = this.document.createElement('span');

        link.href = `/${directory.organization}/${repositoryName}`;
        link.textContent = repositoryName;
        teams.textContent = directory
            .findTeamsForRepository(repositoryName)
            .map((team) => team.name)
            .join(', ');

        result.append(link, teams);

        return result;
    }
}
