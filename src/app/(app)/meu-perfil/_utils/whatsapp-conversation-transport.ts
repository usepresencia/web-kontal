import {
    loadWhatsAppConversationAction,
    sendWhatsAppTemplateAction,
    sendWhatsAppTextAction,
} from '@/actions/whatsapp-conversation';
import { loadWhatsAppTemplatesAction } from '@/actions/whatsapp-templates';
import type { WhatsAppConversation } from '@/lib/api/schemas/whatsapp-conversation';
import type { MessageTemplate } from '@/lib/api/schemas/whatsapp-template';
import type { WhatsAppResult } from '@/lib/api/whatsapp-action-result';

export interface WhatsAppConversationTransport {
    templates(provider: 'META' | 'EVOLUTION'): Promise<WhatsAppResult<MessageTemplate[]>>;
    conversation(
        connectionId: string,
        phone: string,
    ): Promise<WhatsAppResult<WhatsAppConversation>>;
    sendText(
        connectionId: string,
        phone: string,
        text: string,
    ): Promise<WhatsAppResult<WhatsAppConversation>>;
    sendTemplate(
        connectionId: string,
        phone: string,
        templateId: string,
        parameters: string[],
    ): Promise<WhatsAppResult<WhatsAppConversation>>;
}

export const LIVE_CONVERSATION_TRANSPORT: WhatsAppConversationTransport = {
    templates: async provider => {
        const response = await loadWhatsAppTemplatesAction({
            page: 1,
            pageSize: 100,
            search: '',
            status: provider === 'EVOLUTION' ? 'READY' : 'APPROVED',
        });
        return response.ok ? { ok: true, data: response.data.items } : response;
    },
    conversation: loadWhatsAppConversationAction,
    sendText: (connectionId, phone, text) => sendWhatsAppTextAction({ connectionId, phone, text }),
    sendTemplate: (connectionId, phone, templateId, parameters) =>
        sendWhatsAppTemplateAction({ connectionId, phone, templateId, parameters }),
};
