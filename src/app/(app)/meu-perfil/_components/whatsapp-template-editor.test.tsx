// @vitest-environment jsdom
import type { MessageTemplate } from '@/lib/api/schemas/whatsapp-template';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WhatsAppTemplateEditor } from './whatsapp-template-editor';

const { save, notify } = vi.hoisted(() => ({ save: vi.fn(), notify: vi.fn() }));
vi.mock('@/actions/whatsapp-templates', () => ({
    saveWhatsAppTemplateAction: save,
    uploadWhatsAppTemplateMediaAction: vi.fn(),
}));
vi.mock('@/lib/_utils/notify', () => ({ notify }));

const withSiteButton: MessageTemplate = {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'kontal_cobranca',
    language: 'pt_BR',
    category: 'UTILITY',
    status: 'READY',
    bodyText: 'Olá {{1}}, segue a cobrança.',
    headerFormat: null,
    headerText: null,
    footerText: null,
    buttons: [
        { type: 'URL', text: 'Pagar', url: 'https://kontal.test/{{1}}', link: 'PAYMENT_LINK' },
    ],
    variables: [{ source: 'RECIPIENT_NAME' }],
};
const withoutButton: MessageTemplate = { ...withSiteButton, buttons: [] };

const open = (template: MessageTemplate, provider: 'META' | 'EVOLUTION' = 'EVOLUTION') =>
    render(
        <WhatsAppTemplateEditor
            mode="edit"
            source={template}
            provider={provider}
            onClose={vi.fn()}
            onSaved={vi.fn()}
        />,
    );
const PREVIEW = 'Enviar imagem de prévia do link';

beforeEach(() => {
    vi.clearAllMocks();
    save.mockResolvedValue({ ok: true, data: { id: withSiteButton.id, status: 'READY' } });
    HTMLElement.prototype.scrollIntoView = vi.fn();
});
afterEach(cleanup);

describe('imagem de prévia do link no editor', () => {
    it('vem ligada por padrão e não vai no rascunho enquanto estiver ligada', async () => {
        open(withSiteButton);
        const box = screen.getByRole('checkbox', { name: PREVIEW }) as HTMLInputElement;
        expect(box.checked).toBe(true);
        fireEvent.click(screen.getByRole('button', { name: 'Salvar template' }));
        await waitFor(() => expect(save).toHaveBeenCalled());
        expect(save.mock.calls[0][0]).not.toHaveProperty('linkPreview');
    });

    it('desligar grava linkPreview: false no rascunho', async () => {
        open(withSiteButton);
        fireEvent.click(screen.getByRole('checkbox', { name: PREVIEW }));
        fireEvent.click(screen.getByRole('button', { name: 'Salvar template' }));
        await waitFor(() => expect(save).toHaveBeenCalled());
        expect(save.mock.calls[0][0].linkPreview).toBe(false);
    });

    it('template que já estava desligado abre desmarcado', () => {
        open({ ...withSiteButton, linkPreview: false });
        expect((screen.getByRole('checkbox', { name: PREVIEW }) as HTMLInputElement).checked).toBe(
            false,
        );
    });

    it('sem botão de site não há o que mostrar, então o campo não aparece', () => {
        open(withoutButton);
        expect(screen.queryByRole('checkbox', { name: PREVIEW })).toBeNull();
    });

    it('na API oficial da Meta o campo não existe: a imagem iria no cabeçalho do template', () => {
        open(withSiteButton, 'META');
        expect(screen.queryByRole('checkbox', { name: PREVIEW })).toBeNull();
    });
});
