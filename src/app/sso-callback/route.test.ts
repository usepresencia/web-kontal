import { describe, expect, it, vi } from 'vitest';
import { GET } from './route';

describe('GET /sso-callback', () => {
    it('leva ao login com fragmento vazio, para o token não seguir adiante', () => {
        vi.stubEnv('APP_URL', 'https://kontal.web.presencia.com.br');
        const response = GET();
        expect(response.status).toBe(303);
        expect(response.headers.get('location')).toBe(
            'https://kontal.web.presencia.com.br/api/auth/login#',
        );
    });
});
