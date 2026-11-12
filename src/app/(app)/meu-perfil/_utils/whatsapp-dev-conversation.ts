import type {
    ConversationMessage,
    WhatsAppConversation,
} from '@/lib/api/schemas/whatsapp-conversation';
import { templateVariables, type MessageTemplate } from '@/lib/api/schemas/whatsapp-template';
import type { WhatsAppConversationTransport } from './whatsapp-conversation-transport';
import { isWhatsAppDevMode } from './whatsapp-preview';
import type { WhatsAppTemplateTransport } from './whatsapp-template-transport';

const WINDOW_MS = 24 * 60 * 60 * 1000;
const REPLY_DELAY_MS = 3000;

/** Simula a conversa de um contato: a Meta só abre a janela depois da resposta, a Evolution aceita texto livre. */
export function createWhatsAppDevConversation(source: {
    connectionId: string;
    provider: () => 'META' | 'EVOLUTION';
    templates: () => WhatsAppTemplateTransport;
}): WhatsAppConversationTransport {
    if (!isWhatsAppDevMode()) throw new Error('Simulação disponível somente em desenvolvimento.');
    const messages = new Map<string, ConversationMessage[]>();
    const lastInbound = new Map<string, number>();
    let sequence = 0;
    const wait = () => new Promise<void>(resolve => setTimeout(resolve, 250));
    const log = (phone: string) => messages.get(phone) ?? [];
    const add = (
        phone: string,
        direction: ConversationMessage['direction'],
        kind: ConversationMessage['kind'],
        body: string,
    ) => {
        const entry = {
            id: `dev-${++sequence}`,
            direction,
            kind,
            body,
            sentAt: new Date().toISOString(),
        };
        messages.set(phone, [...log(phone), entry]);
        if (direction === 'INBOUND') lastInbound.set(phone, Date.now());
    };
    const scheduleReply = (phone: string) =>
        setTimeout(
            () => add(phone, 'INBOUND', 'TEXT', 'Recebido, obrigado! Vou verificar e retorno.'),
            REPLY_DELAY_MS,
        );
    const view = (phone: string): WhatsAppConversation => {
        const provider = source.provider();
        const last = lastInbound.get(phone);
        const expiresAt = last ? last + WINDOW_MS : null;
        const open = provider === 'EVOLUTION' || (!!expiresAt && expiresAt > Date.now());
        return {
            connectionId: source.connectionId,
            provider,
            phone,
            window: {
                open: provider === 'META' ? open : true,
                expiresAt:
                    provider === 'META' && expiresAt ? new Date(expiresAt).toISOString() : null,
            },
            canSendText: open,
            messages: log(phone),
        };
    };
    return {
        templates: async provider => {
            const response = await source.templates().list({
                page: 1,
                pageSize: 100,
                search: '',
                status: provider === 'EVOLUTION' ? 'READY' : 'APPROVED',
            });
            return response.ok ? { ok: true, data: response.data.items } : response;
        },
        conversation: async (_, phone) => {
            await wait();
            return { ok: true, data: view(phone) };
        },
        sendText: async (_, phone, text) => {
            await wait();
            if (!view(phone).canSendText)
                return {
                    ok: false,
                    message: 'A janela de conversa está fechada. Envie um template para reabri-la.',
                };
            add(phone, 'OUTBOUND', 'TEXT', text);
            return { ok: true, data: view(phone) };
        },
        sendTemplate: async (_, phone, templateId, parameters) => {
            await wait();
            const response = await source.templates().list({
                page: 1,
                pageSize: 100,
                search: '',
                status: 'ALL',
            });
            const template: MessageTemplate | undefined = response.ok
                ? response.data.items.find(item => item.id === templateId)
                : undefined;
            if (!template || parameters.length !== templateVariables(template.bodyText).length)
                return { ok: false, message: 'Preencha todas as variáveis do template.' };
            add(
                phone,
                'OUTBOUND',
                'TEMPLATE',
                template.bodyText.replace(/\{\{(\d+)\}\}/g, (_, n) => parameters[Number(n) - 1]),
            );
            scheduleReply(phone);
            return { ok: true, data: view(phone) };
        },
    };
}
