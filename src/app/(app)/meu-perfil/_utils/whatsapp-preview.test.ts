import { afterEach, describe, expect, it, vi } from 'vitest';
import { createWhatsAppDevTransport } from './whatsapp-dev-transport';
import { isWhatsAppDevMode } from './whatsapp-preview';

afterEach(() => vi.unstubAllEnvs());

describe('prévia do WhatsApp conectado', () => {
    it.each(['production', 'test'])('ignora a query em %s', runtime => {
        vi.stubEnv('NODE_ENV', runtime);
        expect(isWhatsAppDevMode()).toBe(false);
    });
    it('ativa simulação por padrão no desenvolvimento', () => {
        vi.stubEnv('NODE_ENV', 'development');
        expect(isWhatsAppDevMode()).toBe(true);
    });
});

it.each(['production', 'test'])('não cria transporte de simulação em %s', runtime => {
    vi.stubEnv('NODE_ENV', runtime);
    expect(() => createWhatsAppDevTransport('official')).toThrow(
        'Simulação disponível somente em desenvolvimento.',
    );
});

describe('transporte simulado', () => {
    it('começa sem conexão e conecta após as consultas do pareamento', async () => {
        vi.stubEnv('NODE_ENV', 'development');
        const { initialConnection, transport } = createWhatsAppDevTransport('qr');
        expect(initialConnection).toBeNull();
        const started = await transport.start();
        if (!started.ok) throw new Error('start falhou');
        const first = await transport.refresh(started.data.connectionId);
        expect(first.ok && first.data.status).toBe('PENDING');
        const second = await transport.refresh(started.data.connectionId);
        expect(second.ok && second.data.status).toBe('CONNECTED');
    });
    it('começa conectado quando pedido', () => {
        vi.stubEnv('NODE_ENV', 'development');
        expect(createWhatsAppDevTransport('official', true).initialConnection?.status).toBe(
            'CONNECTED',
        );
    });
});
