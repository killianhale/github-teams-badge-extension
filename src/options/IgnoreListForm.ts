import { TeamIgnoreList } from '../models/TeamIgnoreList';
import { TeamIgnoreListStore } from '../stores/TeamIgnoreListStore';

export class IgnoreListForm {
    constructor(
        private readonly document: Document,
        private readonly ignoreListStore: TeamIgnoreListStore,
    ) {}

    async show(): Promise<void> {
        this.ignoredTeamsInput.value = (await this.ignoreListStore.readIgnoreList()).toText();

        this.document.querySelector('#ignore-list-form')?.addEventListener('submit', (event) => {
            event.preventDefault();

            void this.saveIgnoreList();
        });
    }

    private get ignoredTeamsInput(): HTMLTextAreaElement {
        return this.document.querySelector('#ignored-teams') as HTMLTextAreaElement;
    }

    private async saveIgnoreList(): Promise<void> {
        await this.ignoreListStore.saveIgnoreList(TeamIgnoreList.fromText(this.ignoredTeamsInput.value));

        (this.document.querySelector('#ignore-list-status') as HTMLElement).textContent =
            'Saved. Reload any open GitHub tabs to apply it.';
    }
}
