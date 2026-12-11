# Privacy policy

Teams Badge for GitHub shows the teams each repository belongs to in a GitHub organization's
repository list. This is everything it handles, and where it goes.

## What it stores

All of it is kept in the browser's local extension storage, on your device. None of it is synced.

- **Your GitHub personal access tokens**, one for each GitHub account you add, so the extension can
  read teams through the GitHub API.
- **Your list of ignored teams.**
- **Team data read from GitHub**: for each organization you view, its teams' names and the names of
  the repositories each holds, so the API is not asked on every page. A copy older than five
  minutes is no longer used, and is replaced the next time you view that organization.

## What it reads from pages

On github.com the extension reads the address of the page, the names of the repositories in an
organization's repository list, and the username of the signed-in account, which decides which of
your tokens to use. While you filter by team, it asks github.com for the rest of that list, as the
page itself does when you turn its pages, with the session you are already signed in with. Those
names are kept only while the tab is open. It reads nothing on any other site.

## Where data is sent

Apart from that request to github.com, only to `api.github.com`, GitHub's own API, and only these
requests, each made with your token:

- which account a token belongs to, when you add it;
- the teams of an organization whose repository list you open;
- the repositories of each of those teams.

Nothing is sent to the extension's author or to any other party. There is no analytics, tracking,
advertising or remote code, and no data is sold or shared.

## Removing your data

Remove an account on the extension's options page to delete its token. Removing the extension
deletes everything it stored. A token can also be revoked at any time in your GitHub settings.

## Changes and contact

This policy changes only with the extension, and its history is this file's history in the
[repository](https://github.com/killianhale/github-teams-badge-extension). Questions go to the
repository's [issues](https://github.com/killianhale/github-teams-badge-extension/issues).
