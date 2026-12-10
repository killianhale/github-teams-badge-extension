import { describe, expect, it } from 'vitest';

import { Team } from '../../../src/models/Team';

describe('Team', () => {
    it('is read from the name and slug GitHub gives a team', () => {
        const team = Team.fromJson({ name: 'Platform Core', slug: 'platform-core', privacy: 'closed' });

        expect(team).toEqual(new Team('Platform Core', 'platform-core'));
    });

    it.each([null, 'platform', {}, { name: 'Platform' }, { name: 'Platform', slug: 7 }])(
        'refuses %j, which lacks a name or a slug',
        (value) => {
            expect(() => Team.fromJson(value)).toThrow('A team needs a name and a slug.');
        },
    );

    it('is found under its organization by its slug', () => {
        expect(new Team('Platform Core', 'platform-core').getPathInOrganization('acme')).toBe(
            '/orgs/acme/teams/platform-core',
        );
    });
});
