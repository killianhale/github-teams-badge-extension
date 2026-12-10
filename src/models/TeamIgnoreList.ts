import { Team } from './Team';

export class TeamIgnoreList {
    private readonly normalizedEntries: Set<string>;

    constructor(readonly entries: string[]) {
        this.normalizedEntries = new Set(entries.map((entry) => entry.toLowerCase()));
    }

    static fromText(text: string): TeamIgnoreList {
        const entries = text
            .split('\n')
            .map((line) => line.trim())
            .filter((line) => line !== '');

        return new TeamIgnoreList(entries);
    }

    ignores(team: Team): boolean {
        return (
            this.normalizedEntries.has(team.name.toLowerCase()) || this.normalizedEntries.has(team.slug.toLowerCase())
        );
    }

    toText(): string {
        return this.entries.join('\n');
    }
}
