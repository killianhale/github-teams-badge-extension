export class Team {
    constructor(
        readonly name: string,
        readonly slug: string,
    ) {}

    static fromJson(value: unknown): Team {
        const { name, slug } = Object(value) as Record<string, unknown>;

        if (typeof name !== 'string' || typeof slug !== 'string') {
            throw new TypeError('A team needs a name and a slug.');
        }

        return new Team(name, slug);
    }

    getPathInOrganization(organization: string): string {
        return `/orgs/${organization}/teams/${this.slug}`;
    }
}
