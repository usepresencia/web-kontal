import type { TemplateDraft, TemplatePage } from '@/lib/api/schemas/whatsapp-template';
import type { WhatsAppResult } from '@/lib/api/whatsapp-action-result';
import type { TemplateUsage } from './template-usage';
export interface WhatsAppTemplateTransport {
    list(query: {
        page: number;
        pageSize: number;
        search: string;
        status: string;
    }): Promise<WhatsAppResult<TemplatePage>>;
    save(
        draft: TemplateDraft,
        id?: string,
    ): Promise<WhatsAppResult<{ id: string; status: string }>>;
    remove(id: string): Promise<WhatsAppResult<void>>;
    bind(purpose: TemplateUsage, id: string | null): Promise<WhatsAppResult<void>>;
    upload(form: FormData): Promise<WhatsAppResult<{ mediaId: string }>>;
}
