// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createWhatsAppDevTemplates } from '../_utils/whatsapp-dev-templates';
import { WhatsAppTemplatesPanel } from './whatsapp-templates-panel';
const { load, bind, remove, save, upload, notify } = vi.hoisted(() => ({
    load: vi.fn(),
    bind: vi.fn(),
    remove: vi.fn(),
    save: vi.fn(),
    upload: vi.fn(),
    notify: vi.fn(),
}));
vi.mock('@/actions/whatsapp-templates', () => ({
    loadWhatsAppTemplatesAction: load,
    bindWhatsAppTemplateAction: bind,
    deleteWhatsAppTemplateAction: remove,
    saveWhatsAppTemplateAction: save,
    uploadWhatsAppTemplateMediaAction: upload,
}));
vi.mock('@/lib/_utils/notify', () => ({ notify }));

const template = {
    id: '123456789',
    name: 'convite',
    language: 'pt_BR',
    category: 'UTILITY',
    status: 'APPROVED',
    bodyText: '{{1}} {{2}} {{3}} {{4}}',
    headerFormat: null,
    headerText: null,
    footerText: null,
    buttons: [],
    variables: [],
};
const page = (bindings: unknown[] = []) => ({
    ok: true,
    data: { items: [template], page: 1, pageSize: 10, total: 1, bindings },
});

beforeEach(() => {
    vi.clearAllMocks();
    HTMLElement.prototype.scrollIntoView = vi.fn();
    load.mockResolvedValue(page());
    bind.mockResolvedValue({ ok: true, data: undefined });
});
afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
});

it('consulta com paginação e filtros e permite escolher o template aprovado para convites', async () => {
    render(<WhatsAppTemplatesPanel />);
    await screen.findByRole('button', { name: 'convite' });
    expect(load).toHaveBeenCalledWith({ page: 1, pageSize: 10, search: '', status: 'ALL' });
    fireEvent.click(screen.getByRole('button', { name: 'Uso do template convite' }));
    fireEvent.click(await screen.findByRole('option', { name: 'Convites de usuários' }));
    await waitFor(() => expect(bind).toHaveBeenCalledWith('invitation', '123456789'));
    fireEvent.click(screen.getByRole('button', { name: 'Em análise' }));
    await waitFor(() =>
        expect(load).toHaveBeenCalledWith({ page: 1, pageSize: 10, search: '', status: 'PENDING' }),
    );
});

it('mostra o erro da consulta em um toast e encerra o carregamento', async () => {
    load.mockResolvedValue({ ok: false, message: 'Meta indisponível' });
    render(<WhatsAppTemplatesPanel />);
    await waitFor(() => expect(notify).toHaveBeenCalledWith('error', 'Meta indisponível'));
    expect(screen.queryByText('Consultando templates…')).toBeNull();
});

it('remove a seleção de envio sem excluir o template aprovado', async () => {
    load.mockResolvedValue(
        page([
            {
                purpose: 'invitation',
                templateId: template.id,
                name: template.name,
                language: 'pt_BR',
            },
        ]),
    );
    render(<WhatsAppTemplatesPanel />);
    const usage = await screen.findByRole('button', { name: 'Uso do template convite' });
    expect(usage.textContent).toContain('Convites de usuários');
    fireEvent.click(usage);
    fireEvent.click(await screen.findByRole('option', { name: 'Nenhum uso' }));
    await waitFor(() => expect(bind).toHaveBeenCalledWith('invitation', null));
    expect(remove).not.toHaveBeenCalled();
});

it('renderiza e gerencia templates locais em dev sem chamar ações da API', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    render(<WhatsAppTemplatesPanel transport={createWhatsAppDevTemplates('META')} />);
    await screen.findByRole('button', { name: 'convite_usuario' });
    fireEvent.click(screen.getByRole('button', { name: 'Uso do template convite_usuario' }));
    fireEvent.click(await screen.findByRole('option', { name: 'Convites de usuários' }));
    const usage = screen.getByRole('button', { name: 'Uso do template convite_usuario' });
    await waitFor(() => expect(usage.textContent).toContain('Convites de usuários'));
    await waitFor(() => expect(usage.hasAttribute('disabled')).toBe(false));
    fireEvent.click(usage);
    fireEvent.click(await screen.findByRole('option', { name: 'Nenhum uso' }));
    await waitFor(() => expect(usage.textContent).toContain('Selecione o uso'));
    for (const action of [load, bind, remove, save, upload]) expect(action).not.toHaveBeenCalled();
});

it('Evolution permite criar modelos prontos sem aprovação nem etapa obrigatória de exemplos', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    render(
        <WhatsAppTemplatesPanel
            provider="EVOLUTION"
            transport={createWhatsAppDevTemplates('EVOLUTION')}
        />,
    );
    await screen.findByRole('button', { name: 'convite_usuario' });
    expect(screen.queryByRole('button', { name: 'Em análise' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Pronto para uso' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Novo template' }));
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'modelo_evolution' } });
    fireEvent.change(screen.getByLabelText('Corpo da mensagem'), {
        target: { value: 'Olá {{1}}, confira {{2}} em {{3}}.' },
    });
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Enviar para aprovação' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Salvar template' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await screen.findByRole('button', { name: 'modelo_evolution' })).toBeDefined();
});
