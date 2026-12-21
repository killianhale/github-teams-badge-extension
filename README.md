# github-teams-badge-extension

**Teams Badge for GitHub** is a Chrome extension that shows, beside each repository in a GitHub organization's repository list,
a badge for every team the repository belongs to. Each badge links to its team.

The badges appear after the visibility label (`Public`, `Private`) on the organization's home and
on its **Repositories** tab. A team's own repository list is left alone, since the team is already
known there.

[PRIVACY.md](PRIVACY.md) says what the extension stores and where it sends it.

A **Teams** menu beside the list's sort control narrows it to the repositories of the teams you
tick, or to those no team holds. It shows every match in the organization, not only the ones on
the page GitHub is showing, in the order GitHub is sorting by and within whatever its search box is
narrowed to, and the count beside it reads as `23/25 repositories shown`. The list comes from
GitHub's own repository list, read with the session you are signed in with, so it includes the
private repositories a `read:org` token is not shown.

## How it works

- **The content script** (`src/content/`) runs on github.com, finds the repository rows of an
  organization page and adds the badges. GitHub changes pages without reloading, so it watches the
  page and annotates again when the list changes.
- **The background worker** (`src/background/`) answers the content script with the organization's
  teams and the repositories each holds, read from the GitHub API (`src/github/`) and kept for five
  minutes (`src/stores/`).
- **The options page** (`src/options/`, `public/options.html`) saves a personal access token for
  each GitHub account, and the teams to leave out. The token used is the one for the account signed
  in on the page. Tokens are kept in the browser's local extension storage and sent only to
  `api.github.com`.

`src/publishing/` is not part of the extension: it is what `make publish` sends a release to the
Chrome Web Store with.

Only the teams the token's owner can see are shown. A team listed under **Ignored teams** on the
options page, by name or by slug, gets no badge.

## Install it from source

```sh
nvm use
make install
make build
```

Then, in Chrome:

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Choose **Load unpacked** and select the `dist/` folder.
3. The options page opens. Paste a GitHub personal access token and choose **Add**. Use a classic
   token with the `read:org` scope and nothing else; it grants no write access. Where an
   organization enforces single sign-on, authorize the token for it. The token is saved under the
   account it belongs to; add one for each account you switch between.
4. Open, or reload, an organization's repositories on GitHub.

After a change to the source, build again and press the reload arrow on the extension's card.

## Release

1. A push to `main` runs the same verification a pull request ran. Where the version in
   `public/manifest.json` is already published, the run raises its patch number and commits that
   to `main`. It then packs the extension and leaves a **draft** GitHub release carrying the zip,
   named for the version. A draft still open for that version takes the newer zip.
2. Someone reviews the draft, edits its notes if they want, and publishes it.
3. Publishing downloads that zip, uploads it to the Chrome Web Store and submits it for review.
   What reaches the store is the zip the draft carried, not a rebuild.

A version that has not shipped ships as written, so a minor or major release is made by setting
that version in the manifest by hand.

Each step is a make target: `make version`, `make artifacts`, `make release`,
`make artifacts-restore tag=<tag>` and `make publish`. The last reads the store from the environment:

| Variable                        | Holds                                                     |
| ------------------------------- | --------------------------------------------------------- |
| `CHROME_WEB_STORE_PUBLISHER_ID` | The publisher ID, from the Developer Dashboard's settings |
| `CHROME_WEB_STORE_EXTENSION_ID` | The item's 32-character ID                                |
| `CHROME_WEB_STORE_ACCESS_TOKEN` | A Google access token with the `chromewebstore` scope     |

The workflow publishes as a Google service account the store item is shared with, and stores no
Google key: the run proves which repository it is, and Google hands it an access token for the
job. It reads four repository variables, none of them secret: the two IDs above,
`GOOGLE_SERVICE_ACCOUNT`, the service account's email, and `GOOGLE_WORKLOAD_IDENTITY_PROVIDER`, the
provider that trusts this repository.

From a terminal, someone allowed to act as that service account gets the same token with
`gcloud auth print-access-token --impersonate-service-account=<email> --scopes=https://www.googleapis.com/auth/chromewebstore`.

The API cannot create an item, so the first version is uploaded by hand in the Developer
Dashboard.

## Develop

```sh
nvm use
make install
make verify
```

`make help` lists the targets. `make verify` is everything CI runs: formatting, lint, typecheck, the
unit tests with their coverage floor, the build, and the workflows' own lint, which needs
[actionlint](https://github.com/rhysd/actionlint) installed. `make install` arms the git hooks, so
a commit is checked by `make precommit` and its message by commitlint. `make commit` opens a guided
prompt, and the allowed scopes are in `commitlint.config.ts`.

Unit tests mirror `src/` under `tests/unit/`.
