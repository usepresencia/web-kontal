import type { WhatsAppConnection } from '@/lib/api/schemas/whatsapp';
import { createWhatsAppDevConversation } from './whatsapp-dev-conversation';
import { createWhatsAppDevTemplates } from './whatsapp-dev-templates';
import { isWhatsAppDevMode } from './whatsapp-preview';
import type { WhatsAppTransport } from './whatsapp-transport';
const PLACEHOLDER =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==';
const POLLS_UNTIL_PAIRED = 2;

/** Cria o transporte simulado; sem `connected`, a empresa começa sem conexão, como no fluxo real. */
export function createWhatsAppDevTransport(mode: 'official' | 'qr', connected = false) {
    if (!isWhatsAppDevMode()) throw new Error('Simulação disponível somente em desenvolvimento.');
    const base: WhatsAppConnection = {
        id: '00000000-0000-4000-8000-000000000001',
        provider: mode === 'qr' ? 'EVOLUTION' : 'META',
        status: 'CONNECTED',
        phoneNumber: '(11) 90000-0000',
        displayName: 'Kontal · Demonstração',
        canSend: true,
        blockers: [],
        qualityRating: null,
        checkedAt: null,
        connectedAt: '2026-11-07T00:00:00.000Z',
    };
    let current: WhatsAppConnection | null = connected ? { ...base } : null;
    let pairingPolls = 0;
    const wait = () => new Promise<void>(resolve => setTimeout(resolve, 350));
    const catalogs = {
        META: createWhatsAppDevTemplates('META'),
        EVOLUTION: createWhatsAppDevTemplates('EVOLUTION'),
    };
    const conversation = createWhatsAppDevConversation({
        connectionId: base.id,
        provider: () => current?.provider ?? base.provider,
        templates: () => transport.templates!,
    });
    const transport: WhatsAppTransport = {
        conversation,
        get templates() {
            return catalogs[current?.provider ?? base.provider];
        },
        list: async () => {
            await wait();
            return { ok: true, data: current ? [current] : [] };
        },
        start: async () => {
            await wait();
            current = { ...base, provider: 'EVOLUTION', status: 'PENDING', canSend: false };
            pairingPolls = 0;
            return { ok: true, data: { connectionId: current.id, qrCodeBase64: PLACEHOLDER } };
        },
        qr: async () => {
            await wait();
            if (current?.status === 'CONNECTED')
                return {
                    ok: true,
                    data: { connectionId: current.id, qrCodeBase64: null, connection: current },
                };
            return { ok: true, data: { connectionId: base.id, qrCodeBase64: PLACEHOLDER } };
        },
        refresh: async () => {
            await wait();
            if (current?.status === 'PENDING' && ++pairingPolls >= POLLS_UNTIL_PAIRED)
                current = {
                    ...base,
                    provider: current.provider,
                    checkedAt: new Date().toISOString(),
                };
            return current
                ? { ok: true, data: { ...current, checkedAt: new Date().toISOString() } }
                : { ok: false, message: 'Conexão simulada não encontrada.' };
        },
        disconnect: async () => {
            await wait();
            current = null;
            return { ok: true };
        },
        connectMeta: async () => {
            await wait();
            current = { ...base, provider: 'META', checkedAt: new Date().toISOString() };
            return { ok: true, data: current };
        },
        confirmQr: async () => {
            await wait();
            current = { ...base, provider: 'EVOLUTION', checkedAt: new Date().toISOString() };
            return { ok: true, data: current };
        },
    };
    return { initialConnection: current, transport };
}
