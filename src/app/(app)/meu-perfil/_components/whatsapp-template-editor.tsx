'use client';
import {
    saveWhatsAppTemplateAction,
    uploadWhatsAppTemplateMediaAction,
} from '@/actions/whatsapp-templates';
import { FILTER_PILL_CLASS } from '@/lib/_components/filter-field';
import { PillInput, PillSelect } from '@/lib/_components/pill-fields';
import { Button } from '@/lib/_components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    MODAL_CLASS,
} from '@/lib/_components/ui/dialog';
import { cn } from '@/lib/_utils/cn';
import { notify } from '@/lib/_utils/notify';
import {
    TEMPLATE_CATEGORY_LABELS,
    templateVariables,
    type MessageTemplate,
    type TemplateDraft,
} from '@/lib/api/schemas/whatsapp-template';
import { ArrowRight, Save } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTemplateFields } from '../_hooks/use-template-fields';
import { isWhatsAppDevMode } from '../_utils/whatsapp-preview';
import { buildTemplateDraft } from '../_utils/whatsapp-template-draft';
import type { WhatsAppTemplateTransport } from '../_utils/whatsapp-template-transport';
import { checkTemplateForm } from '../_utils/whatsapp-template-validation';
import { WhatsAppTemplateBodyField } from './whatsapp-template-body-field';
import { WhatsAppTemplateButtons } from './whatsapp-template-buttons';
import { WhatsAppTemplateExampleFields } from './whatsapp-template-example-fields';
import { WhatsAppTemplateHeaderFields } from './whatsapp-template-header-fields';
import { WhatsAppTemplatePreview } from './whatsapp-template-preview';
import { WhatsAppTemplateVariableMapping } from './whatsapp-template-variable-mapping';
const LOCKED_FIELD_CLASS = 'bg-muted/25 text-muted-foreground border-border/50 border shadow-none';

const TITLES = { create: 'Novo template', edit: 'Editar template', duplicate: 'Duplicar template' };

/** Descrição do modal pelo ambiente: simulação local, Evolution ou Meta. */
function describeEditor(isEvolution: boolean): string {
    if (isWhatsAppDevMode()) return 'Crie e teste mensagens na simulação local.';
    return isEvolution
        ? 'Crie uma mensagem para usar nos envios da empresa.'
        : 'Crie uma mensagem e envie para aprovação da Meta.';
}

/** Aviso de sucesso depois de salvar o template. */
function savedMessage(isEvolution: boolean): string {
    if (isWhatsAppDevMode()) return 'Template salvo na simulação local.';
    return isEvolution
        ? 'Template salvo e pronto para uso.'
        : 'Template enviado para análise da Meta.';
}

/** Modal de criação, edição e duplicação de template, em uma ou duas etapas. */
export function WhatsAppTemplateEditor({
    source,
    mode,
    onClose,
    onSaved,
    transport,
    provider = 'META',
}: {
    source?: MessageTemplate;
    mode: 'create' | 'edit' | 'duplicate';
    onClose: () => void;
    onSaved: () => void;
    transport?: WhatsAppTemplateTransport;
    provider?: 'META' | 'EVOLUTION';
}) {
    const isEvolution = provider === 'EVOLUTION';
    const api =
        isWhatsAppDevMode() && transport
            ? transport
            : { save: saveWhatsAppTemplateAction, upload: uploadWhatsAppTemplateMediaAction };
    const contentRef = useRef<HTMLDivElement>(null);
    const [f, set] = useTemplateFields(source, mode);
    const [step, setStep] = useState<'form' | 'examples'>('form');
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');
    useEffect(() => {
        if (!contentRef.current) return;
        contentRef.current.scrollTop = 0;
        contentRef.current
            .querySelector<HTMLInputElement>(step === 'examples' ? '#example-1' : '#template-name')
            ?.focus({ preventScroll: true });
    }, [step]);
    const variables = templateVariables(f.body);
    const auth = !isEvolution && f.category === 'AUTHENTICATION';
    const locked = mode === 'edit' && !isEvolution;

    /** Envia o arquivo do cabeçalho, quando houver, e devolve o cabeçalho do rascunho. */
    const resolveHeader = async (): Promise<TemplateDraft['header'] | { error: string }> => {
        if (auth || f.headerMode === 'NONE') return undefined;
        if (f.headerMode === 'TEXT') return { format: 'TEXT', text: f.headerText };
        if (!f.file) return { error: 'Selecione a mídia do cabeçalho.' };
        const data = new FormData();
        data.set('file', f.file);
        const upload = await api.upload(data);
        if (!upload.ok) return { error: upload.message ?? 'Não foi possível enviar o arquivo.' };
        return {
            format: f.headerMode as 'IMAGE' | 'VIDEO' | 'DOCUMENT',
            mediaId: upload.data.mediaId,
        };
    };

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        setError('');
        const check = checkTemplateForm({
            name: f.name,
            body: f.body,
            auth,
            isEvolution,
            variables,
            step,
            examples: f.examples,
            buttons: f.buttons,
            headerMode: f.headerMode,
        });
        if (check && 'error' in check) {
            setError(check.error);
            return;
        }
        if (check) {
            setStep(check.next);
            return;
        }
        setPending(true);
        try {
            const header = await resolveHeader();
            if (header && 'error' in header) {
                setError(header.error);
                return;
            }
            const draft = buildTemplateDraft(f, { auth, isEvolution, header });
            const result = await api.save(draft, mode === 'edit' ? source?.id : undefined);
            if (!result.ok) {
                setError(result.message ?? 'Não foi possível salvar o template.');
                return;
            }
            notify('success', savedMessage(isEvolution));
            onSaved();
        } catch {
            setError('Não foi possível concluir. Tente novamente.');
        } finally {
            setPending(false);
        }
    };

    const continues = !isEvolution && !auth && variables.length > 0 && step === 'form';
    const submitLabel = pending
        ? isEvolution
            ? 'Salvando…'
            : 'Enviando…'
        : continues
          ? 'Continuar'
          : isEvolution
            ? 'Salvar template'
            : 'Enviar para aprovação';
    const showsLinkPreview =
        isEvolution &&
        (f.headerMode === 'NONE' || f.headerMode === 'TEXT') &&
        f.buttons.some(button => button.type === 'URL');

    return (
        <Dialog
            open
            onOpenChange={open => {
                if (!open && !pending) onClose();
            }}
        >
            <DialogContent
                ref={contentRef}
                className={cn(
                    MODAL_CLASS,
                    'scrollbar-hidden max-h-[90dvh] w-[calc(100%-2rem)] max-w-5xl',
                )}
            >
                <DialogHeader className="pr-6">
                    <DialogTitle className="font-display text-xl font-bold tracking-tight">
                        {TITLES[mode]}
                    </DialogTitle>
                    <DialogDescription>{describeEditor(isEvolution)}</DialogDescription>
                </DialogHeader>
                <form onSubmit={submit}>
                    <fieldset
                        disabled={pending}
                        className="grid min-w-0 items-start gap-6 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]"
                    >
                        <div className="min-w-0 space-y-4">
                            {step === 'form' ? (
                                <>
                                    <PillInput
                                        label="Nome"
                                        name="template-name"
                                        value={f.name}
                                        onChange={e => set('name', e.target.value)}
                                        required
                                        maxLength={100}
                                        readOnly={locked}
                                        className={cn(
                                            FILTER_PILL_CLASS,
                                            locked && LOCKED_FIELD_CLASS,
                                        )}
                                    />
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <PillSelect
                                            className={FILTER_PILL_CLASS}
                                            label="Categoria"
                                            name="template-category"
                                            value={f.category}
                                            onChange={v => set('category', v as typeof f.category)}
                                            options={Object.entries(TEMPLATE_CATEGORY_LABELS)
                                                .filter(
                                                    ([value]) =>
                                                        !isEvolution || value !== 'AUTHENTICATION',
                                                )
                                                .map(([value, label]) => ({ value, label }))}
                                        />
                                        <PillInput
                                            label="Idioma"
                                            name="template-language"
                                            value={f.language}
                                            onChange={e => set('language', e.target.value)}
                                            required
                                            readOnly={locked}
                                            maxLength={10}
                                            className={cn(
                                                FILTER_PILL_CLASS,
                                                locked && LOCKED_FIELD_CLASS,
                                            )}
                                        />
                                    </div>
                                    {auth ? (
                                        <div className="space-y-4">
                                            <p className="text-muted-foreground text-sm">
                                                A Meta define o texto do código de uso único e o
                                                botão Copiar código.
                                            </p>
                                            <PillInput
                                                label="Validade do código (minutos)"
                                                name="template-expiry"
                                                type="number"
                                                min={1}
                                                max={90}
                                                value={f.expiry}
                                                onChange={e => set('expiry', e.target.value)}
                                                className={FILTER_PILL_CLASS}
                                            />
                                        </div>
                                    ) : (
                                        <>
                                            <WhatsAppTemplateHeaderFields
                                                mode={f.headerMode}
                                                text={f.headerText}
                                                file={f.file}
                                                onModeChange={value => set('headerMode', value)}
                                                onTextChange={value => set('headerText', value)}
                                                onFileChange={value => set('file', value)}
                                            />
                                            <WhatsAppTemplateBodyField
                                                body={f.body}
                                                onChange={value => set('body', value)}
                                                variables={variables}
                                            />
                                            <PillInput
                                                label="Rodapé (opcional)"
                                                name="template-footer"
                                                value={f.footer}
                                                onChange={e => set('footer', e.target.value)}
                                                maxLength={60}
                                                className={FILTER_PILL_CLASS}
                                            />
                                            <WhatsAppTemplateButtons
                                                buttons={f.buttons}
                                                onChange={value => set('buttons', value)}
                                                isEvolution={isEvolution}
                                            />
                                            {showsLinkPreview && (
                                                <label className="flex items-start gap-2 pl-4 text-sm">
                                                    <input
                                                        type="checkbox"
                                                        aria-label="Enviar imagem de prévia do link"
                                                        className="accent-primary mt-0.5 size-4"
                                                        checked={f.linkPreview}
                                                        onChange={event =>
                                                            set('linkPreview', event.target.checked)
                                                        }
                                                    />
                                                    <span>
                                                        Enviar imagem de prévia do link
                                                        <span className="text-muted-foreground block text-xs">
                                                            A imagem do Kontal aparece junto do
                                                            botão de site.
                                                        </span>
                                                    </span>
                                                </label>
                                            )}
                                        </>
                                    )}
                                </>
                            ) : (
                                <WhatsAppTemplateExampleFields
                                    variables={variables}
                                    examples={f.examples}
                                    onChange={value => set('examples', value)}
                                />
                            )}
                        </div>
                        <div className="min-w-0 space-y-4">
                            {!auth && (
                                <WhatsAppTemplateVariableMapping
                                    body={f.body}
                                    variables={variables}
                                    mappings={f.mappings}
                                    onChange={(number, variable) =>
                                        set('mappings', { ...f.mappings, [number]: variable })
                                    }
                                />
                            )}
                            <WhatsAppTemplatePreview
                                auth={auth}
                                headerMode={f.headerMode}
                                headerText={f.headerText}
                                fileName={f.file?.name}
                                body={f.body}
                                examples={f.examples}
                                footer={f.footer}
                                buttons={f.buttons}
                            />
                        </div>
                    </fieldset>
                    {error && (
                        <p role="alert" className="text-destructive mt-4 text-sm">
                            {error}
                        </p>
                    )}
                    <DialogFooter className="mt-6 flex-wrap gap-2">
                        <Button
                            type="button"
                            variant="cancel"
                            size="action"
                            disabled={pending}
                            onClick={() => (step === 'examples' ? setStep('form') : onClose())}
                        >
                            {step === 'examples' ? 'Voltar' : 'Cancelar'}
                        </Button>
                        <Button type="submit" variant="save" size="action" disabled={pending}>
                            {continues ? (
                                <ArrowRight className="text-accent size-4" aria-hidden="true" />
                            ) : (
                                <Save className="text-accent size-4" aria-hidden="true" />
                            )}
                            {submitLabel}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
