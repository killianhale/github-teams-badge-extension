import { vi } from 'vitest';

export function stubChromeStorage(contents: Record<string, unknown> = {}) {
    const local = {
        get: vi.fn((key: string) => Promise.resolve(key in contents ? { [key]: contents[key] } : {})),
        set: vi.fn((entries: Record<string, unknown>) => {
            Object.assign(contents, entries);

            return Promise.resolve();
        }),
    };

    vi.stubGlobal('chrome', { storage: { local } });

    return local;
}
