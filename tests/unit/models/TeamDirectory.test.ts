import { describe, expect, it } from 'vitest';

import { Team } from '../../../src/models/Team';
import { TeamDirectory } from '../../../src/models/TeamDirectory';
import { TeamIgnoreList } from '../../../src/models/TeamIgnoreList';

describe('TeamDirectory', () => {
    const platform = new Team('Platform', 'platform');
    const design = new Team('Design', 'design');
    const everyone = new Team('Everyone', 'everyone');
    const directory = new TeamDirectory(
        'acme',
        new Map([
            ['site', [platform, design]],
            ['api', [platform]],
            ['handbook', [everyone]],
        ]),
    );

    it('finds every team a repository belongs to', () => {
        expect(directory.findTeamsForRepository('site')).toEqual([platform, design]);
    });

    it('finds no team for a repository none holds', () => {
        expect(directory.findTeamsForRepository('attic')).toEqual([]);
    });

    it('lists each team once, by name', () => {
        expect(directory.listTeams()).toEqual([design, everyone, platform]);
    });

    it('lists the repositories a team holds, by name', () => {
        expect(directory.listRepositories()).toEqual(['api', 'handbook', 'site']);
    });

    it('leaves a repository held only by excluded teams with no team, and itself as it was', () => {
        const withoutSome = directory.excludeTeams(new TeamIgnoreList(['everyone', 'Design']));

        expect(withoutSome.organization).toBe('acme');
        expect(withoutSome.listTeams()).toEqual([platform]);
        expect(withoutSome.findTeamsForRepository('site')).toEqual([platform]);
        expect(withoutSome.listRepositories()).toEqual(['api', 'site']);
        expect(directory.listTeams()).toEqual([design, everyone, platform]);
    });

    it('survives being sent as JSON', () => {
        const received = TeamDirectory.fromJson(JSON.parse(JSON.stringify(directory.toJson())));

        expect(received.organization).toBe('acme');
        expect(received.findTeamsForRepository('site')).toEqual([platform, design]);
        expect(received.listRepositories()).toEqual(['api', 'handbook', 'site']);
    });

    it('refuses a value naming no organization', () => {
        expect(() => TeamDirectory.fromJson({ repositories: {} })).toThrow('A team directory needs its organization.');
    });
});
