// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';

import { IgnoreListForm } from '../../../src/options/IgnoreListForm';
import { UserTokenForm } from '../../../src/options/UserTokenForm';

vi.mock('../../../src/options/IgnoreListForm');
vi.mock('../../../src/options/UserTokenForm');

describe('the options entry point', () => {
    it('shows the user token form and the ignore list form', async () => {
        vi.mocked(UserTokenForm.prototype.show).mockResolvedValue();
        vi.mocked(IgnoreListForm.prototype.show).mockResolvedValue();

        await import('../../../src/options/main');

        expect(UserTokenForm.prototype.show).toHaveBeenCalledTimes(1);
        expect(IgnoreListForm.prototype.show).toHaveBeenCalledTimes(1);
    });
});
