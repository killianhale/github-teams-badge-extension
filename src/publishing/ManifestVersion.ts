export class ManifestVersion {
    private static readonly versionPattern = /("version"\s*:\s*")(\d+)\.(\d+)\.(\d+)(")/;

    static raisePatch(manifestText: string): string {
        if (!ManifestVersion.versionPattern.test(manifestText)) {
            throw new Error('The manifest names no version of the form 1.2.3.');
        }

        return manifestText.replace(
            ManifestVersion.versionPattern,
            (_, opening: string, major: string, minor: string, patch: string, closing: string) =>
                `${opening}${major}.${minor}.${Number(patch) + 1}${closing}`,
        );
    }
}
