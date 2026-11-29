import { vi } from 'vitest';

export const APP = 'https://kontal.web.presencia.com.br';

export const auth = {
    sessionCookieName: '__Host-web-kontal-session',
    startLogin: vi.fn(),
    finishLogin: vi.fn(),
};

export const cookie = (name: string, value: string, maxAge: number) => ({
    name,
    value,
    options: {
        httpOnly: true as const,
        sameSite: 'lax' as const,
        path: '/' as const,
        secure: true,
        maxAge,
    },
});
