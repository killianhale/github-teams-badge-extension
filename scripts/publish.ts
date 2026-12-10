import { readFileSync } from 'node:fs';

import { ChromeWebStore } from '../src/publishing/ChromeWebStore';

const packagePaths = process.argv.slice(2);

if (packagePaths.length !== 1) {
    throw new Error('Name the one packed extension to publish: make artifacts-restore tag=<tag>, then make publish.');
}

const store = ChromeWebStore.fromEnvironment(process.env);

await store.uploadPackage(new Blob([readFileSync(packagePaths[0])]));
await store.submitForReview();

console.log(`Submitted ${packagePaths[0]} to the Chrome Web Store for review.`);
