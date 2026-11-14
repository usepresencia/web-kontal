'use client';
import {
    bindWhatsAppTemplateAction,
    deleteWhatsAppTemplateAction,
    loadWhatsAppTemplatesAction,
    saveWhatsAppTemplateAction,
    uploadWhatsAppTemplateMediaAction,
} from '@/actions/whatsapp-templates';
import { Pagination } from '@/lib/_components/pagination';
import { Button } from '@/lib/_components/ui/button';
import { ConfirmationDialog } from '@/lib/_components/ui/confirmation-dialog';
import { LoadingOverlay } from '@/lib/_components/ui/loading-overlay';
import { notify } from '@/lib/_utils/notify';
import {
    TEMPLATE_STATUS_LABELS,
    templateVariables,
    type MessageTemplate,
    type TemplatePage,
} from '@/lib/api/schemas/whatsapp-template';
import { FileText, Plus, RefreshCw, Search } from 'lucide-react';
import { useEffect, useState, useTransition } from 'react';
import { isWhatsAppDevMode } from '../_utils/whatsapp-preview';
import type { WhatsAppTemplateTransport } from '../_utils/whatsapp-template-transport';
import { WhatsAppTemplateCard } from './whatsapp-template-card';
import { WhatsAppTemplateEditor } from './whatsapp-template-editor';
const LIVE_TEMPLATES: WhatsAppTemplateTransport = {
    list: loadWhatsAppTemplatesAction,
    save: saveWhatsAppTemplateAction,
    remove: deleteWhatsAppTemplateAction,
    bind: bindWhatsAppTemplateAction,
    upload: uploadWhatsAppTemplateMediaAction,
};
export function WhatsAppTemplatesPanel({
    transport,
    provider = 'META',
}: { transport?: WhatsAppTemplateTransport; provider?: 'META' | 'EVOLUTION' } = {}) {
    const isEvolution = provider === 'EVOLUTION';
    const simulation = isWhatsAppDevMode() ? (transport ?? null) : null;
    const api = simulation ?? LIVE_TEMPLATES;
    const [query, setQuery] = useState({ page: 1, pageSize: 10, search: '', status: 'ALL' });
    const [search, setSearch] = useState(''),
        [revision, setRevision] = useState(0);
    const [data, setData] = useState<TemplatePage | null>(null),
        [loading, setLoading] = useState(true),
        [loadError, setLoadError] = useState(false);
    const [editor, setEditor] = useState<{
        mode: 'create' | 'edit' | 'duplicate';
        source?: MessageTemplate;
    } | null>(null);
    const [remove, setRemove] = useState<MessageTemplate | null>(null);
    const [pending, startTransition] = useTransition();
    const refresh = () => setRevision(value => value + 1);
    useEffect(() => {
        const timer = setTimeout(() => {
            setQuery(current =>
                current.search === search ? current : { ...current, search, page: 1 },
            );
        }, 300);
        return () => clearTimeout(timer);
    }, [search]);
    useEffect(() => {
        let active = true;
        setLoading(true);
        setLoadError(false);
        void api
            .list(query)
            .then(result => {
                if (!active) return;
                if (result.ok) setData(result.data);
                else {
                    setLoadError(true);
                    notify('error', result.message ?? 'Não foi possível consultar os templates.');
                }
            })
            .catch(() => {
                if (active) {
                    setLoadError(true);
                    notify('error', 'Não foi possível consultar os templates.');
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [query, revision, api]);
    const bind = (purpose: 'invitation' | 'notification', templateId: string | null) =>
        startTransition(async () => {
            try {
                const result = await api.bind(purpose, templateId);
                if (result.ok) {
                    notify('success', 'Template selecionado para os envios do Kontal.');
                    refresh();
                } else notify('error', result.message ?? 'Não foi possível selecionar o template.');
            } catch {
                notify('error', 'Não foi possível selecionar o template. Tente novamente.');
            }
        });
    const canBind = (template: MessageTemplate, count: number) =>
        (simulation && ['APPROVED', 'READY'].includes(template.status)) ||
        (template.status === (isEvolution ? 'READY' : 'APPROVED') &&
            template.category === 'UTILITY' &&
            !template.requiresExtraParameters &&
            templateVariables(template.bodyText).length === count &&
            (isEvolution || !template.headerFormat || template.headerFormat === 'TEXT'));
    return (
        <section className="relative mt-6 min-h-56 space-y-5" aria-label="Templates do WhatsApp">
            <LoadingOverlay
                isLoading={(!data && loading) || pending}
                scope="container"
                message="Consultando templates…"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 className="font-display flex items-center gap-2 text-lg font-semibold">
                        <FileText className="size-5" />
                        Templates
                    </h3>
                    <p className="text-muted-foreground mt-1 text-sm">
                        {isEvolution
                            ? 'Modelos da empresa, disponíveis para envio assim que você salvar.'
                            : 'Mensagens aprovadas para enviar fora da janela de 24 horas.'}
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="cancel"
                        size="action"
                        onClick={refresh}
                        disabled={loading || pending}
                    >
                        <RefreshCw className="size-4" />
                        Atualizar
                    </Button>
                    <Button
                        variant="save"
                        size="action"
                        onClick={() => setEditor({ mode: 'create' })}
                    >
                        <Plus className="text-accent size-4" />
                        Novo template
                    </Button>
                </div>
            </div>
            <p className="bg-background text-muted-foreground rounded-2xl p-4 text-sm">
                {isEvolution
                    ? 'Na API WhatsApp Presencia, os templates ficam prontos ao salvar, sem aprovação da Meta e sem janela de 24 horas.'
                    : 'Na API WhatsApp Business, a Meta analisa os templates antes de liberar o uso.'}{' '}
                Para convites, use quatro variáveis: nome, empresa, e-mail e link. Para
                notificações, use três: título, descrição e link.
            </p>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex flex-wrap gap-1" role="group" aria-label="Filtrar por status">
                    {(isEvolution
                        ? ['ALL', 'READY']
                        : ['ALL', 'APPROVED', 'PENDING', 'REJECTED']
                    ).map(status => (
                        <Button
                            key={status}
                            variant={query.status === status ? 'save' : 'cancel'}
                            size="sm"
                            className="rounded-full"
                            aria-pressed={query.status === status}
                            onClick={() => setQuery(current => ({ ...current, status, page: 1 }))}
                        >
                            {status === 'ALL' ? 'Todos' : TEMPLATE_STATUS_LABELS[status]}
                        </Button>
                    ))}
                </div>
                <form
                    onSubmit={event => {
                        event.preventDefault();
                        setQuery(current => ({ ...current, search, page: 1 }));
                    }}
                    role="search"
                    className="relative w-full sm:max-w-64"
                >
                    <Search
                        className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2"
                        aria-hidden="true"
                    />
                    <input
                        type="search"
                        name="template-search"
                        placeholder="Buscar templates…"
                        aria-label="Buscar templates"
                        value={search}
                        onChange={event => setSearch(event.target.value)}
                        maxLength={100}
                        className="bg-card placeholder:text-muted-foreground focus-visible:ring-ring h-10 w-full min-w-0 rounded-full pr-4 pl-10 text-sm shadow-sm outline-none focus-visible:ring-2"
                    />
                </form>
            </div>
            {loadError ? (
                <p className="text-muted-foreground py-6 text-center text-sm">
                    Não foi possível carregar os templates. Use Atualizar para tentar novamente.
                </p>
            ) : !loading && !data?.items.length ? (
                <p className="text-muted-foreground py-6 text-center text-sm">
                    Nenhum template encontrado.
                </p>
            ) : (
                <div className="flex flex-col gap-2" aria-busy={loading}>
                    {data?.items.map(template => (
                        <WhatsAppTemplateCard
                            key={template.id}
                            template={template}
                            pending={pending}
                            selectedUsage={(() => {
                                const purpose = data.bindings.find(
                                    binding => binding.templateId === template.id,
                                )?.purpose;
                                return purpose === 'invitation' || purpose === 'notification'
                                    ? purpose
                                    : '';
                            })()}
                            usageOptions={[
                                {
                                    value: 'invitation',
                                    label: 'Convites de usuários',
                                    disabled: !canBind(template, 4),
                                },
                                {
                                    value: 'notification',
                                    label: 'Notificações contábeis',
                                    disabled: !canBind(template, 3),
                                },
                            ]}
                            onEdit={() => setEditor({ mode: 'edit', source: template })}
                            onDuplicate={() => setEditor({ mode: 'duplicate', source: template })}
                            onRemove={() => setRemove(template)}
                            onBind={purpose => {
                                if (purpose) bind(purpose, template.id);
                                else {
                                    const current = data.bindings.find(
                                        binding =>
                                            binding.templateId === template.id &&
                                            (binding.purpose === 'invitation' ||
                                                binding.purpose === 'notification'),
                                    );
                                    if (current)
                                        bind(
                                            current.purpose as 'invitation' | 'notification',
                                            null,
                                        );
                                }
                            }}
                        />
                    ))}
                </div>
            )}
            {data && (
                <Pagination
                    page={data.page}
                    pageSize={data.pageSize}
                    total={data.total}
                    onPageChange={page => setQuery(current => ({ ...current, page }))}
                    onPageSizeChange={pageSize =>
                        setQuery(current => ({ ...current, pageSize, page: 1 }))
                    }
                />
            )}
            {editor && (
                <WhatsAppTemplateEditor
                    provider={provider}
                    {...editor}
                    transport={simulation ?? undefined}
                    onClose={() => setEditor(null)}
                    onSaved={() => {
                        setEditor(null);
                        refresh();
                    }}
                />
            )}
            <ConfirmationDialog
                open={!!remove}
                onOpenChange={open => {
                    if (!open) setRemove(null);
                }}
                title="Remover template?"
                description={`O template ${remove?.name ?? ''} será removido ${isEvolution ? 'do Kontal' : 'na Meta'} e deixará de ser usado nos envios desta empresa.`}
                confirmLabel="Remover template"
                variant="destructive"
                onConfirm={async () => {
                    if (!remove) return;
                    const result = await api.remove(remove.id).catch(() => null);
                    if (!result?.ok) {
                        notify('error', result?.message ?? 'Não foi possível remover.');
                        throw new Error('Falha ao remover template');
                    }
                    notify('success', 'Template removido.');
                    setRemove(null);
                    refresh();
                }}
            />
        </section>
    );
}
