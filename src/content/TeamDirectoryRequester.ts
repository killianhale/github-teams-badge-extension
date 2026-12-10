import { TeamDirectory } from '../models/TeamDirectory';

export class TeamDirectoryRequester {
    private readonly requestsByUserAndOrganization = new Map<string, Promise<TeamDirectory | undefined>>();
    private readonly reportedProblems = new Set<string>();

    requestForUser(user: string, organization: string): Promise<TeamDirectory | undefined> {
        const key = `${user}/${organization}`;
        const request =
            this.requestsByUserAndOrganization.get(key) ??
            this.sendRequest(user, organization).then((directory) => {
                if (!directory) {
                    this.requestsByUserAndOrganization.delete(key);
                }

                return directory;
            });

        this.requestsByUserAndOrganization.set(key, request);

        return request;
    }

    private async sendRequest(user: string, organization: string): Promise<TeamDirectory | undefined> {
        try {
            const response: unknown = await chrome.runtime.sendMessage({ organization, user });
            const { directory, problem } = Object(response) as Record<string, unknown>;

            if (directory !== undefined) {
                return TeamDirectory.fromJson(directory);
            }

            this.reportProblem(String(problem));
        } catch (error) {
            this.reportProblem(error instanceof Error ? error.message : String(error));
        }

        return undefined;
    }

    private reportProblem(problem: string): void {
        if (this.reportedProblems.has(problem)) {
            return;
        }

        this.reportedProblems.add(problem);

        console.warn(`Teams Badge for GitHub: ${problem}`);
    }
}
