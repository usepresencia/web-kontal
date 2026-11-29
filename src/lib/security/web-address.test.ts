import { describe, expect, it } from 'vitest';
import { isWebAddress } from './web-address';

describe('isWebAddress', () => {
    it.each(['https://www.asaas.com/i/abc', 'http://localhost:3000/x'])('aceita %s', value => {
        expect(isWebAddress(value)).toBe(true);
    });

    it.each([
        'javascript:alert(1)',
        'JaVaScRiPt:alert(1)',
        'data:text/html,<script>alert(1)</script>',
        'file:///etc/passwd',
        '//evil.example/x',
        '/relativo',
        '',
    ])('rejeita %s', value => {
        expect(isWebAddress(value)).toBe(false);
    });
});
