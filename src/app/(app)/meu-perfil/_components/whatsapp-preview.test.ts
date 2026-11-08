import { afterEach, describe, expect, it, vi } from 'vitest';
import { isWhatsAppConnectedPreview } from './whatsapp-preview';

afterEach(() => vi.unstubAllEnvs());

describe('prévia do WhatsApp conectado', () => {
    it.each(['production', 'test'])('ignora a query em %s', runtime => {
        vi.stubEnv('NODE_ENV', runtime);
        expect(isWhatsAppConnectedPreview('conectado')).toBe(false);
    });
    it('exige desenvolvimento e o valor explícito da prévia', () => {
        vi.stubEnv('NODE_ENV', 'development');
        expect(isWhatsAppConnectedPreview('conectado')).toBe(true);
        expect(isWhatsAppConnectedPreview(undefined)).toBe(false);
        expect(isWhatsAppConnectedPreview('true')).toBe(false);
        expect(isWhatsAppConnectedPreview(['conectado'])).toBe(false);
    });
});
