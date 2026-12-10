// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { RepositoryRow } from '../../../src/content/RepositoryRow';
import { Team } from '../../../src/models/Team';

describe('RepositoryRow', () => {
    const teams = [new Team('Platform', 'platform'), new Team('Design', 'design')];
    let row: RepositoryRow;

    beforeEach(() => {
        document.body.innerHTML =
            '<div><a href="/acme/site">site</a><span class="Label ml-1">Private</span><p></p></div>';
        row = new RepositoryRow('site', document.querySelector('.Label') as Element);
    });

    it('puts a badge for each team after the visibility label, in order', () => {
        row.showTeams(teams, 'acme');

        const children = [...(document.body.firstElementChild as Element).children];

        expect(children.map((child) => child.textContent)).toEqual(['site', 'Private', 'Platform', 'Design', '']);
    });

    it('links each badge to its team, styled as the visibility label is', () => {
        row.showTeams(teams, 'acme');

        const badge = document.querySelector('.github-teams-badge') as HTMLAnchorElement;

        expect(badge.getAttribute('href')).toBe('/orgs/acme/teams/platform');
        expect(badge.className).toBe('Label ml-1 github-teams-badge');
        expect(badge.title).toBe('Team: Platform');
    });

    it('carries over the attributes the repositories tab styles its label by', () => {
        document.body.innerHTML =
            '<div><span class="prc-Label" data-size="small" data-variant="secondary" data-component="Label">Public</span></div>';

        new RepositoryRow('site', document.querySelector('.prc-Label') as Element).showTeams(teams, 'acme');

        const badge = document.querySelector('.github-teams-badge') as HTMLAnchorElement;

        expect(badge.getAttribute('data-teams-badge-subject')).toBe('acme/site/platform');
        expect(badge.getAttribute('data-size')).toBe('small');
        expect(badge.getAttribute('data-variant')).toBe('secondary');
    });

    it('adds nothing to a row that already shows its teams', () => {
        row.showTeams(teams, 'acme');
        row.showTeams(teams, 'acme');

        expect(document.querySelectorAll('.github-teams-badge')).toHaveLength(2);
    });

    it('replaces the badges left on a row GitHub reused for another repository', () => {
        row.showTeams(teams, 'acme');

        new RepositoryRow('api', document.querySelector('.Label') as Element).showTeams([teams[1]], 'acme');

        const badges = [...document.querySelectorAll('.github-teams-badge')];

        expect(badges.map((badge) => badge.textContent)).toEqual(['Design']);
        expect(badges[0].getAttribute('data-teams-badge-subject')).toBe('acme/api/design');
    });

    it('removes the badges left on a row reused for a repository no team holds', () => {
        row.showTeams(teams, 'acme');

        new RepositoryRow('orphan', document.querySelector('.Label') as Element).showTeams([], 'acme');

        expect(document.querySelectorAll('.github-teams-badge')).toHaveLength(0);
    });

    it('leaves the badges it already shows in place, untouched', () => {
        row.showTeams(teams, 'acme');

        const shownBadges = [...document.querySelectorAll('.github-teams-badge')];

        row.showTeams(teams, 'acme');

        expect([...document.querySelectorAll('.github-teams-badge')]).toEqual(shownBadges);
        expect(shownBadges.every((badge) => badge.isConnected)).toBe(true);
    });

    it('shows nothing on a label GitHub has already taken off the page', () => {
        const detachedLabel = document.createElement('span');

        new RepositoryRow('site', detachedLabel).showTeams(teams, 'acme');

        expect(detachedLabel.nextSibling).toBeNull();
        expect(document.querySelectorAll('.github-teams-badge')).toHaveLength(0);
    });

    it('adds nothing for a repository no team holds', () => {
        row.showTeams([], 'acme');

        expect(document.querySelectorAll('.github-teams-badge')).toHaveLength(0);
    });
});
