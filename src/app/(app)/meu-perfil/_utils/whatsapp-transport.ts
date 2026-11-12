import type { FormState } from '@/lib/_utils/form';
import type { WhatsAppConnection, whatsappQrSchema } from '@/lib/api/schemas/whatsapp';
import type { WhatsAppResult } from '@/lib/api/whatsapp-action-result';
import type { z } from 'zod';
import type { WhatsAppConversationTransport } from './whatsapp-conversation-transport';
import type { WhatsAppTemplateTransport } from './whatsapp-template-transport';
export type WhatsAppQr = z.infer<typeof whatsappQrSchema>;
export interface WhatsAppTransport {
    templates?: WhatsAppTemplateTransport;
    conversation?: WhatsAppConversationTransport;
    list(): Promise<WhatsAppResult<WhatsAppConnection[]>>;
    start(): Promise<WhatsAppResult<WhatsAppQr>>;
    qr(id: string): Promise<WhatsAppResult<WhatsAppQr>>;
    refresh(id: string): Promise<WhatsAppResult<WhatsAppConnection>>;
    disconnect(id: string): Promise<FormState>;
    connectMeta?(): Promise<WhatsAppResult<WhatsAppConnection>>;
    confirmQr?(): Promise<WhatsAppResult<WhatsAppConnection>>;
}
