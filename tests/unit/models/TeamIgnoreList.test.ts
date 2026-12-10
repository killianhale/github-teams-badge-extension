import { describe, expect, it } from 'vitest';

import { Team } from '../../../src/models/Team';
import { TeamIgnoreList } from '../../../src/models/TeamIgnoreList';

describe('TeamIgnoreList', () => {
    const platformCore = new Team('Platform Core', 'platform-core');

    it.each([
        ['Platform Core', true],
        ['platform core', true],
        ['platform-core', true],
        ['PLATFORM-CORE', true],
        ['Platform', false],
        ['design', false],
    ])('holding %j, ignoring Platform Core is %s', (entry, isIgnored) => {
        expect(new TeamIgnoreList([entry]).ignores(platformCore)).toBe(isIgnored);
    });

    it('ignores nothing when empty', () => {
        expect(new TeamIgnoreList([]).ignores(platformCore)).toBe(false);
    });

    it('reads one team per line, dropping blank lines and the space around a name', () => {
        expect(TeamIgnoreList.fromText('  Platform Core \n\n\tdesign\n').entries).toEqual(['Platform Core', 'design']);
    });

    it('is written back one team per line, as it was entered', () => {
        expect(new TeamIgnoreList(['Platform Core', 'design']).toText()).toBe('Platform Core\ndesign');
    });
});
