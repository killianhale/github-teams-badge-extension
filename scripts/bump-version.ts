import { readFileSync, writeFileSync } from 'node:fs';

import { ManifestVersion } from '../src/publishing/ManifestVersion';

const manifestPath = 'public/manifest.json';

writeFileSync(manifestPath, ManifestVersion.raisePatch(readFileSync(manifestPath, 'utf-8')));
