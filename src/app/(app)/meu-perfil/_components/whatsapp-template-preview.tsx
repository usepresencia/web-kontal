import type { TemplateButton } from '@/lib/api/schemas/whatsapp-template';
import { FileText, ImageIcon } from 'lucide-react';

const AUTH_BODY = 'Seu código de confirmação é {{1}}. Não compartilhe este código.';

/** Texto do corpo com as variáveis trocadas pelos exemplos já informados. */
function fillExamples(body: string, examples: Record<number, string>): string {
    return body.replace(/\{\{(\d+)\}\}/g, (match, n) => examples[Number(n)] || match);
}

/** Prévia aproximada de como a mensagem do template aparece no WhatsApp. */
export function WhatsAppTemplatePreview({
    auth,
    headerMode,
    headerText,
    fileName,
    body,
    examples,
    footer,
    buttons,
}: {
    auth: boolean;
    headerMode: string;
    headerText: string;
    fileName?: string;
    body: string;
    examples: Record<number, string>;
    footer: string;
    buttons: TemplateButton[];
}) {
    return (
        <aside className="bg-background min-w-0 rounded-2xl p-4">
            <h3 className="text-muted-foreground mb-4 text-xs font-medium uppercase">
                Prévia da mensagem
            </h3>
            <div className="bg-card space-y-3 rounded-2xl p-4 shadow-sm">
                {!auth && headerMode === 'TEXT' && (
                    <p className="font-semibold break-words">{headerText}</p>
                )}
                {!auth && !['NONE', 'TEXT'].includes(headerMode) && (
                    <div className="text-muted-foreground bg-background flex items-center gap-2 rounded-xl p-4 text-sm">
                        {headerMode === 'IMAGE' ? (
                            <ImageIcon className="size-5" />
                        ) : (
                            <FileText className="size-5" />
                        )}
                        {fileName ?? 'Mídia do cabeçalho'}
                    </div>
                )}
                <p className="text-sm break-words whitespace-pre-wrap">
                    {auth
                        ? AUTH_BODY
                        : fillExamples(body, examples) || 'Sua mensagem aparecerá aqui.'}
                </p>
                {!auth && footer && (
                    <p className="text-muted-foreground text-xs break-words">{footer}</p>
                )}
                {(auth ? [{ text: 'Copiar código' }] : buttons).map((button, index) => (
                    <div
                        key={index}
                        className="border-border text-positive border-t pt-2 text-center text-sm break-words"
                    >
                        {button.text || 'Botão'}
                    </div>
                ))}
            </div>
            <p className="text-muted-foreground mt-4 text-xs">
                A aparência final pode variar no WhatsApp.
            </p>
        </aside>
    );
}
