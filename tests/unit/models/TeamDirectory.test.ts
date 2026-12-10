import { describe, expect, it } from 'vitest';

import { Team } from '../../../src/models/Team';
import { TeamDirectory } from '../../../src/models/TeamDirectory';

describe('TeamDirectory', () => {
    const platform = new Team('Platform', 'platform');
    const design = new Team('Design', 'design');
    const directory = new TeamDirectory('acme', new Map([['site', [platform, design]]]));

    it('finds every team a repository belongs to', () => {
        expect(directory.findTeamsForRepository('site')).toEqual([platform, design]);
    });

    it('finds no team for a repository none holds', () => {
        expect(directory.findTeamsForRepository('unowned')).toEqual([]);
    });

    it('survives being sent as JSON', () => {
        const received = TeamDirectory.fromJson(JSON.parse(JSON.stringify(directory.toJson())));

        expect(received.organization).toBe('acme');
        expect(received.findTeamsForRepository('site')).toEqual([platform, design]);
    });

    it('refuses a value naming no organization', () => {
        expect(() => TeamDirectory.fromJson({ repositories: {} })).toThrow('A team directory needs its organization.');
    });
});
