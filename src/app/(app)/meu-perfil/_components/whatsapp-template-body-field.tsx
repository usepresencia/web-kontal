'use client';

import { Button } from '@/lib/_components/ui/button';
import { Plus } from 'lucide-react';

const TEXTAREA_CLASS =
    'bg-card focus-visible:ring-ring w-full rounded-2xl border-0 p-4 text-sm shadow-sm outline-none focus-visible:ring-2';

/** Corpo do template, com o atalho para acrescentar a próxima variável numerada. */
export function WhatsAppTemplateBodyField({
    body,
    onChange,
    variables,
}: {
    body: string;
    onChange: (body: string) => void;
    variables: number[];
}) {
    const nextVariable = variables.length ? Math.max(...variables) + 1 : 1;
    return (
        <div>
            <label
                htmlFor="template-body"
                className="text-muted-foreground mb-1 block pl-4 text-xs font-medium"
            >
                Corpo da mensagem
            </label>
            <textarea
                id="template-body"
                value={body}
                onChange={event => onChange(event.target.value)}
                rows={5}
                maxLength={1024}
                className={TEXTAREA_CLASS}
            />
            <div className="mt-2 flex items-center justify-between">
                <Button
                    type="button"
                    variant="cancel"
                    size="action"
                    onClick={() => onChange(`${body} {{${nextVariable}}}`)}
                >
                    <Plus className="size-4" />
                    Adicionar variável
                </Button>
                <span className="text-muted-foreground text-xs">{body.length}/1024</span>
            </div>
        </div>
    );
}
