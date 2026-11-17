import {
    templateDraftSchema,
    type MessageTemplate,
    type TemplatePage,
} from '@/lib/api/schemas/whatsapp-template';
import { SITE } from '@/lib/config/site';
import { isWhatsAppDevMode } from './whatsapp-preview';
import type { WhatsAppTemplateTransport } from './whatsapp-template-transport';
export function createWhatsAppDevTemplates(
    provider: 'META' | 'EVOLUTION' = 'META',
): WhatsAppTemplateTransport {
    if (!isWhatsAppDevMode()) throw new Error('Simulação disponível somente em desenvolvimento.');
    const initial = {
        language: 'pt_BR',
        category: 'UTILITY',
        status: provider === 'EVOLUTION' ? 'READY' : 'APPROVED',
        headerFormat: null,
        headerText: null,
        footerText: null,
        buttons: [],
    } as const;
    let templates: MessageTemplate[] = [
        {
            ...initial,
            buttons: [],
            id: '90000000001',
            variables: [
                { source: 'RECIPIENT_NAME' },
                { source: 'MANUAL' },
                { source: 'MANUAL' },
                { source: 'MANUAL' },
            ],
            name: 'convite_usuario',
            bodyText:
                'Olá, {{1}}! Você foi convidado para acessar {{2}} no Kontal. Entre com {{3}} e aceite em {{4}}.',
        },
        {
            ...initial,
            buttons: [],
            id: '90000000003',
            variables: [
                { source: 'RECIPIENT_NAME' },
                { source: 'REQUEST_TITLE' },
                { source: 'REQUEST_DETAIL' },
            ],
            name: 'solicitar_informacao',
            bodyText:
                'Olá, {{1}}! Precisamos de uma informação: {{2}}. Detalhes: {{3}}. Pode nos ajudar?',
        },
        {
            ...initial,
            buttons: [],
            id: '90000000002',
            variables: [
                { source: 'REQUEST_TITLE' },
                { source: 'REQUEST_DETAIL', fallback: 'sem detalhes' },
                { source: 'FIXED', value: 'https://app.kontal.com.br' },
            ],
            name: 'notificacao_contabil',
            bodyText: '{{1}}\n\n{{2}}\n\nAcesse: {{3}}',
        },
        {
            ...initial,
            buttons: [],
            id: '90000000004',
            variables: [
                { source: 'RECIPIENT_NAME' },
                { source: 'TITLE_DESCRIPTION' },
                { source: 'TITLE_AMOUNT' },
                { source: 'TITLE_DUE_DATE' },
            ],
            name: 'lembrete_vencimento',
            bodyText: 'Olá, {{1}}! O título {{2}} no valor de {{3}} vence em {{4}}.',
        },
        {
            ...initial,
            buttons: [],
            id: '90000000005',
            variables: [
                { source: 'RECIPIENT_NAME' },
                { source: 'TITLE_DESCRIPTION' },
                { source: 'TITLE_AMOUNT' },
                { source: 'TITLE_DUE_DATE' },
            ],
            name: 'aviso_atraso',
            bodyText: 'Olá, {{1}}! O título {{2}} no valor de {{3}} venceu em {{4}}.',
        },
    ];
    let sequence = 90000000005;
    let bindings: TemplatePage['bindings'] = [];
    const wait = () => new Promise<void>(resolve => setTimeout(resolve, 250));
    return {
        list: async query => {
            await wait();
            const rows = templates.filter(
                t =>
                    (query.status === 'ALL' || t.status === query.status) &&
                    t.name.includes(query.search),
            );
            return {
                ok: true,
                data: {
                    items: rows.slice(
                        (query.page - 1) * query.pageSize,
                        query.page * query.pageSize,
                    ),
                    total: rows.length,
                    page: query.page,
                    pageSize: query.pageSize,
                    bindings: [...bindings],
                },
            };
        },
        save: async (draft, id) => {
            await wait();
            const parsed = templateDraftSchema.safeParse(draft);
            if (!parsed.success) return { ok: false, message: 'Revise os dados do template.' };
            if (templates.some(t => t.name === draft.name && t.id !== id))
                return { ok: false, message: 'Já existe um template com esse nome.' };
            if (id && !templates.some(t => t.id === id))
                return { ok: false, message: 'Template não encontrado.' };
            const item: MessageTemplate = {
                id: id ?? (provider === 'EVOLUTION' ? crypto.randomUUID() : String(++sequence)),
                name: draft.name,
                language: draft.language,
                category: draft.category,
                status: provider === 'EVOLUTION' ? 'READY' : 'PENDING',
                bodyText:
                    draft.category === 'AUTHENTICATION'
                        ? 'Seu código de confirmação é {{1}}.'
                        : draft.bodyText,
                headerFormat: draft.header?.format ?? null,
                headerText: draft.header?.text ?? null,
                footerText: draft.footerText ?? null,
                buttons: draft.buttons.map(button =>
                    button.type === 'URL' ? { ...button, url: `${SITE.url}/{{1}}` } : button,
                ),
                variables: draft.variables ?? [],
            };
            templates = id ? templates.map(t => (t.id === id ? item : t)) : [item, ...templates];
            bindings = bindings.filter(b => b.templateId !== id);
            return { ok: true, data: { id: item.id, status: item.status } };
        },
        remove: async id => {
            await wait();
            templates = templates.filter(t => t.id !== id);
            bindings = bindings.filter(b => b.templateId !== id);
            return { ok: true, data: undefined };
        },
        bind: async (purpose, id) => {
            await wait();
            const item = templates.find(t => t.id === id);
            if (id && (!item || !['APPROVED', 'READY'].includes(item.status)))
                return { ok: false, message: 'Escolha um template aprovado e compatível.' };
            bindings = bindings.filter(b => b.purpose !== purpose && (!id || b.templateId !== id));
            if (item)
                bindings.push({
                    purpose,
                    templateId: item.id,
                    name: item.name,
                    language: item.language,
                });
            return { ok: true, data: undefined };
        },
        upload: async form => {
            await wait();
            const file = form.get('file');
            if (
                !(file instanceof File) ||
                !file.size ||
                !['image/png', 'image/jpeg', 'application/pdf', 'video/mp4'].includes(file.type) ||
                file.size > (file.type.startsWith('image/') ? 5 : 16) * 1024 * 1024
            )
                return { ok: false, message: 'Arquivo inválido para a simulação.' };
            return { ok: true, data: { mediaId: crypto.randomUUID() } };
        },
    };
}
