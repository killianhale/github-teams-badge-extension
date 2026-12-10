// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';

import { TeamBadgeAnnotator } from '../../../src/content/TeamBadgeAnnotator';

vi.mock('../../../src/content/TeamBadgeAnnotator');

describe('the content entry point', () => {
    it('annotates the page as it stands, then watches the whole document', async () => {
        vi.mocked(TeamBadgeAnnotator.prototype.annotatePage).mockResolvedValue();

        await import('../../../src/content/main');

        expect(TeamBadgeAnnotator.prototype.annotatePage).toHaveBeenCalledTimes(1);
        expect(TeamBadgeAnnotator.prototype.watchForChanges).toHaveBeenCalledExactlyOnceWith(document.documentElement);
    });
});
