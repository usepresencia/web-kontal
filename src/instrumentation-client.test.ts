// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

const original = Document.prototype.createElement;
const load = async () => {
    vi.resetModules();
    await import('./instrumentation-client');
};

beforeEach(() => {
    Document.prototype.createElement = original;
    document.head.innerHTML = '';
});

describe('preparo do navegador', () => {
    it('desliga a compilação do zod, que a CSP bloqueia', async () => {
        await load();
        expect(z.config().jitless).toBe(true);
    });

    it('põe o nonce dos scripts nas <style> criadas, mesmo sem o script do layout', async () => {
        const script = document.createElement('script');
        script.setAttribute('nonce', 'abc');
        document.head.append(script);
        await load();
        expect(document.createElement('style').getAttribute('nonce')).toBe('abc');
        expect(document.createElement('div').getAttribute('nonce')).toBeNull();
    });

    it('não altera a criação de elementos sem nonce na página', async () => {
        await load();
        expect(Document.prototype.createElement).toBe(original);
    });
});
