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
    editableButtons,
    TEMPLATE_CATEGORY_LABELS,
    templateVariables,
    type MessageTemplate,
    type TemplateButton,
    type TemplateDraft,
    type TemplateVariable,
} from '@/lib/api/schemas/whatsapp-template';
import { ArrowRight, Save, Upload } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { isWhatsAppDevMode } from '../_utils/whatsapp-preview';
import type { WhatsAppTemplateTransport } from '../_utils/whatsapp-template-transport';
import { checkTemplateForm } from '../_utils/whatsapp-template-validation';
import { WhatsAppTemplateBodyField } from './whatsapp-template-body-field';
import { WhatsAppTemplateButtons } from './whatsapp-template-buttons';
import { WhatsAppTemplatePreview } from './whatsapp-template-preview';
import { WhatsAppTemplateVariableMapping } from './whatsapp-template-variable-mapping';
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
    const fileRef = useRef<HTMLInputElement>(null);
    const [name, setName] = useState(
        source ? source.name + (mode === 'duplicate' ? '_copia' : '') : '',
    );
    const [category, setCategory] = useState<TemplateDraft['category']>(
        (source?.category as TemplateDraft['category']) ?? 'UTILITY',
    );
    const [language, setLanguage] = useState(source?.language ?? 'pt_BR');
    const [body, setBody] = useState(source?.bodyText ?? '');
    const [headerMode, setHeaderMode] = useState(source?.headerFormat ?? 'NONE');
    const [headerText, setHeaderText] = useState(source?.headerText ?? '');
    const [footer, setFooter] = useState(source?.footerText ?? '');
    const [buttons, setButtons] = useState<TemplateButton[]>(() =>
        editableButtons(source?.buttons ?? []),
    );
    const [examples, setExamples] = useState<Record<number, string>>({});
    const [mappings, setMappings] = useState<Record<number, TemplateVariable>>(() =>
        Object.fromEntries((source?.variables ?? []).map((value, index) => [index + 1, value])),
    );
    const [linkPreview, setLinkPreview] = useState(source?.linkPreview ?? true);
    const [file, setFile] = useState<File | null>(null);
    const [expiry, setExpiry] = useState('10');
    const [step, setStep] = useState<'form' | 'examples'>('form');
    const [pending, setPending] = useState(false),
        [error, setError] = useState('');
    useEffect(() => {
        if (!contentRef.current) return;
        contentRef.current.scrollTop = 0;
        contentRef.current
            .querySelector<HTMLInputElement>(step === 'examples' ? '#example-1' : '#template-name')
            ?.focus({ preventScroll: true });
    }, [step]);
    const variables = templateVariables(body);
    const auth = !isEvolution && category === 'AUTHENTICATION';
    const submit = async (event: FormEvent) => {
        event.preventDefault();
        setError('');
        const check = checkTemplateForm({
            name,
            body,
            auth,
            isEvolution,
            variables,
            step,
            examples,
            buttons,
            headerMode,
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
            let header: TemplateDraft['header'];
            if (!auth && headerMode !== 'NONE') {
                if (headerMode === 'TEXT') header = { format: 'TEXT', text: headerText };
                else {
                    if (!file) {
                        setError('Selecione a mídia do cabeçalho.');
                        return;
                    }
                    const data = new FormData();
                    data.set('file', file);
                    const upload = await api.upload(data);
                    if (!upload.ok) {
                        setError(upload.message ?? 'Não foi possível enviar o arquivo.');
                        return;
                    }
                    header = {
                        format: headerMode as 'IMAGE' | 'VIDEO' | 'DOCUMENT',
                        mediaId: upload.data.mediaId,
                    };
                }
            }
            const draft: TemplateDraft = {
                name,
                language,
                category,
                bodyText: auth ? '' : body,
                bodyExamples: auth || isEvolution ? [] : variables.map(number => examples[number]),
                buttons: auth ? [] : buttons,
                variables: auth
                    ? []
                    : variables.map(number => mappings[number] ?? { source: 'MANUAL' }),
                ...(header ? { header } : {}),
                ...(!auth && footer ? { footerText: footer } : {}),
                ...(isEvolution && !linkPreview ? { linkPreview: false } : {}),
                ...(auth
                    ? { securityRecommendation: true, codeExpirationMinutes: Number(expiry) }
                    : {}),
            };
            const result = await api.save(draft, mode === 'edit' ? source?.id : undefined);
            if (!result.ok) {
                setError(result.message ?? 'Não foi possível salvar o template.');
                return;
            }
            notify(
                'success',
                isWhatsAppDevMode()
                    ? 'Template salvo na simulação local.'
                    : isEvolution
                      ? 'Template salvo e pronto para uso.'
                      : 'Template enviado para análise da Meta.',
            );
            onSaved();
        } catch {
            setError('Não foi possível concluir. Tente novamente.');
        } finally {
            setPending(false);
        }
    };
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
                        {mode === 'edit'
                            ? 'Editar template'
                            : mode === 'duplicate'
                              ? 'Duplicar template'
                              : 'Novo template'}
                    </DialogTitle>
                    <DialogDescription>
                        {isWhatsAppDevMode()
                            ? 'Crie e teste mensagens na simulação local.'
                            : isEvolution
                              ? 'Crie uma mensagem para usar nos envios da empresa.'
                              : 'Crie uma mensagem e envie para aprovação da Meta.'}
                    </DialogDescription>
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
                                        value={name}
                                        onChange={e => setName(e.target.value)}
                                        required
                                        maxLength={100}
                                        readOnly={mode === 'edit' && !isEvolution}
                                        className={cn(
                                            FILTER_PILL_CLASS,
                                            mode === 'edit' &&
                                                !isEvolution &&
                                                'bg-muted/25 text-muted-foreground border-border/50 border shadow-none',
                                        )}
                                    />
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <PillSelect
                                            className={FILTER_PILL_CLASS}
                                            label="Categoria"
                                            name="template-category"
                                            value={category}
                                            onChange={v =>
                                                setCategory(v as TemplateDraft['category'])
                                            }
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
                                            value={language}
                                            onChange={e => setLanguage(e.target.value)}
                                            required
                                            readOnly={mode === 'edit' && !isEvolution}
                                            maxLength={10}
                                            className={cn(
                                                FILTER_PILL_CLASS,
                                                mode === 'edit' &&
                                                    !isEvolution &&
                                                    'bg-muted/25 text-muted-foreground border-border/50 border shadow-none',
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
                                                value={expiry}
                                                onChange={e => setExpiry(e.target.value)}
                                                className={FILTER_PILL_CLASS}
                                            />
                                        </div>
                                    ) : (
                                        <>
                                            <PillSelect
                                                className={FILTER_PILL_CLASS}
                                                label="Cabeçalho"
                                                name="template-header"
                                                value={headerMode}
                                                onChange={value => {
                                                    setHeaderMode(value);
                                                    setFile(null);
                                                }}
                                                options={[
                                                    { value: 'NONE', label: 'Sem cabeçalho' },
                                                    { value: 'TEXT', label: 'Texto' },
                                                    { value: 'IMAGE', label: 'Imagem' },
                                                    { value: 'VIDEO', label: 'Vídeo' },
                                                    { value: 'DOCUMENT', label: 'Documento PDF' },
                                                ]}
                                            />
                                            {headerMode === 'TEXT' && (
                                                <PillInput
                                                    label="Texto do cabeçalho"
                                                    name="template-header-text"
                                                    value={headerText}
                                                    onChange={e => setHeaderText(e.target.value)}
                                                    maxLength={60}
                                                    required
                                                    className={FILTER_PILL_CLASS}
                                                />
                                            )}
                                            {!['NONE', 'TEXT'].includes(headerMode) && (
                                                <div className="bg-background rounded-2xl p-4">
                                                    <label
                                                        htmlFor="template-media"
                                                        className="mb-2 flex items-center gap-2 text-sm"
                                                    >
                                                        <Upload className="size-4" />
                                                        Mídia do cabeçalho
                                                    </label>
                                                    <input
                                                        ref={fileRef}
                                                        id="template-media"
                                                        type="file"
                                                        accept={
                                                            headerMode === 'IMAGE'
                                                                ? 'image/jpeg,image/png'
                                                                : headerMode === 'VIDEO'
                                                                  ? 'video/mp4'
                                                                  : 'application/pdf'
                                                        }
                                                        onChange={e =>
                                                            setFile(e.target.files?.[0] ?? null)
                                                        }
                                                        className="sr-only"
                                                        tabIndex={-1}
                                                    />
                                                    <Button
                                                        type="button"
                                                        variant="save"
                                                        size="action"
                                                        className="max-w-full"
                                                        onClick={() => fileRef.current?.click()}
                                                    >
                                                        <Upload
                                                            className="text-accent size-4"
                                                            aria-hidden="true"
                                                        />
                                                        <span className="truncate">
                                                            {file?.name ?? 'Selecionar arquivo'}
                                                        </span>
                                                    </Button>
                                                    <p className="text-muted-foreground mt-2 text-xs">
                                                        Imagens até 5 MB; vídeos e PDFs até 16 MB.
                                                        Na edição ou duplicação, selecione o arquivo
                                                        novamente.
                                                    </p>
                                                </div>
                                            )}
                                            <WhatsAppTemplateBodyField
                                                body={body}
                                                onChange={setBody}
                                                variables={variables}
                                            />
                                            <PillInput
                                                label="Rodapé (opcional)"
                                                name="template-footer"
                                                value={footer}
                                                onChange={e => setFooter(e.target.value)}
                                                maxLength={60}
                                                className={FILTER_PILL_CLASS}
                                            />
                                            <WhatsAppTemplateButtons
                                                buttons={buttons}
                                                onChange={setButtons}
                                                isEvolution={isEvolution}
                                            />
                                            {isEvolution &&
                                                (headerMode === 'NONE' || headerMode === 'TEXT') &&
                                                buttons.some(button => button.type === 'URL') && (
                                                    <label className="flex items-start gap-2 pl-4 text-sm">
                                                        <input
                                                            type="checkbox"
                                                            aria-label="Enviar imagem de prévia do link"
                                                            className="accent-primary mt-0.5 size-4"
                                                            checked={linkPreview}
                                                            onChange={event =>
                                                                setLinkPreview(event.target.checked)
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
                                <>
                                    <h3 className="font-medium">Exemplos das variáveis</h3>
                                    <p className="text-muted-foreground text-sm">
                                        A Meta usa estes exemplos na análise. Não informe dados
                                        reais de clientes.
                                    </p>
                                    {variables.map(number => (
                                        <PillInput
                                            key={number}
                                            label={`Exemplo de {{${number}}}`}
                                            name={`example-${number}`}
                                            value={examples[number] ?? ''}
                                            onChange={e =>
                                                setExamples(current => ({
                                                    ...current,
                                                    [number]: e.target.value,
                                                }))
                                            }
                                            required
                                            maxLength={200}
                                            className={FILTER_PILL_CLASS}
                                        />
                                    ))}
                                </>
                            )}
                        </div>
                        <div className="min-w-0 space-y-4">
                            {!auth && (
                                <WhatsAppTemplateVariableMapping
                                    body={body}
                                    variables={variables}
                                    mappings={mappings}
                                    onChange={(number, variable) =>
                                        setMappings(current => ({ ...current, [number]: variable }))
                                    }
                                />
                            )}
                            <WhatsAppTemplatePreview
                                auth={auth}
                                headerMode={headerMode}
                                headerText={headerText}
                                fileName={file?.name}
                                body={body}
                                examples={examples}
                                footer={footer}
                                buttons={buttons}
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
                            {!isEvolution && !auth && variables.length > 0 && step === 'form' ? (
                                <ArrowRight className="text-accent size-4" aria-hidden="true" />
                            ) : (
                                <Save className="text-accent size-4" aria-hidden="true" />
                            )}
                            {pending
                                ? isEvolution
                                    ? 'Salvando…'
                                    : 'Enviando…'
                                : !isEvolution && !auth && variables.length && step === 'form'
                                  ? 'Continuar'
                                  : isEvolution
                                    ? 'Salvar template'
                                    : 'Enviar para aprovação'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
