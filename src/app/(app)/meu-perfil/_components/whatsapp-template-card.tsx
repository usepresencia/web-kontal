'use client';
import { FILTER_PILL_CLASS } from '@/lib/_components/filter-field';
import { Button } from '@/lib/_components/ui/button';
import { cn } from '@/lib/_utils/cn';
import {
    TEMPLATE_CATEGORY_LABELS,
    TEMPLATE_STATUS_LABELS,
    templateVariables,
    type MessageTemplate,
} from '@/lib/api/schemas/whatsapp-template';
import { Copy, Globe, Info, KeyRound, Megaphone, Trash2, TriangleAlert } from 'lucide-react';
import { isFullyMapped } from '../_utils/conversation-variables';
import type { TemplateUsage } from '../_utils/template-usage';
import { PillMultiSelect } from './pill-multi-select';

const CATEGORY_ICONS = { UTILITY: Info, MARKETING: Megaphone, AUTHENTICATION: KeyRound };
const STATUS_TONES: Record<string, string> = {
    APPROVED: 'bg-positive/10 text-positive',
    READY: 'bg-positive/10 text-positive',
    PENDING: 'bg-warning/10 text-warning',
    REJECTED: 'bg-negative/10 text-negative',
    PAUSED: 'bg-warning/10 text-warning',
};
export function WhatsAppTemplateCard({
    template,
    pending,
    usageOptions,
    selectedUsages,
    onEdit,
    onDuplicate,
    onRemove,
    onBind,
}: {
    template: MessageTemplate;
    pending: boolean;
    usageOptions: { value: TemplateUsage; label: string; disabled: boolean }[];
    selectedUsages: TemplateUsage[];
    onEdit: () => void;
    onDuplicate: () => void;
    onRemove: () => void;
    /** Vincula (true) ou desvincula (false) o template do uso. */
    onBind: (usage: TemplateUsage, bound: boolean) => void;
}) {
    const Icon = CATEGORY_ICONS[template.category as keyof typeof CATEGORY_ICONS] ?? Info;
    const count = templateVariables(template.bodyText).length;
    const unmapped =
        template.category !== 'AUTHENTICATION' && count > 0 && !isFullyMapped(template);
    return (
        <article className="bg-card relative grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-3 rounded-2xl p-4 shadow-sm">
            <button
                type="button"
                aria-label={template.name}
                onClick={onEdit}
                disabled={pending}
                className="focus-visible:after:ring-ring flex min-w-0 cursor-pointer items-start gap-3 rounded-xl text-left outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:after:ring-2 disabled:cursor-default"
            >
                <span
                    className={cn(
                        'bg-background text-foreground flex size-10 shrink-0 items-center justify-center rounded-2xl sm:size-12',
                        template.category === 'AUTHENTICATION' && 'bg-positive/10 text-positive',
                    )}
                >
                    <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="block min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold break-all">
                            {template.name}
                        </span>
                        <span
                            className={cn(
                                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold',
                                STATUS_TONES[template.status] ??
                                    'bg-background text-muted-foreground',
                            )}
                        >
                            <span
                                className="size-1.5 shrink-0 rounded-full bg-current"
                                aria-hidden="true"
                            />
                            {TEMPLATE_STATUS_LABELS[template.status] ?? template.status}
                        </span>
                        <span className="bg-background rounded-full px-2.5 py-0.5 text-xs">
                            {TEMPLATE_CATEGORY_LABELS[template.category] ?? template.category}
                        </span>
                        <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
                            <Globe className="size-3.5" aria-hidden="true" />
                            {template.language}
                        </span>
                        {unmapped && (
                            <span className="bg-negative/10 text-destructive inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold">
                                <TriangleAlert className="size-3.5" aria-hidden="true" />
                                Variáveis sem mapeamento
                            </span>
                        )}
                    </span>
                    <span className="text-muted-foreground mt-1.5 block truncate text-sm">
                        {template.bodyText}
                    </span>
                </span>
            </button>
            <div className="flex flex-col items-end gap-2">
                <div className="relative z-10 flex items-center gap-1">
                    <Button
                        type="button"
                        variant="cancel"
                        size="icon"
                        disabled={pending}
                        aria-label={`Duplicar ${template.name}`}
                        onClick={onDuplicate}
                    >
                        <Copy className="size-4" aria-hidden="true" />
                    </Button>
                    <Button
                        type="button"
                        variant="cancel"
                        size="icon"
                        className="hover:text-negative"
                        disabled={pending}
                        aria-label={`Remover ${template.name}`}
                        onClick={onRemove}
                    >
                        <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                </div>
                {count > 0 && (
                    <span className="text-xs font-semibold whitespace-nowrap">
                        {count} {count === 1 ? 'VARIÁVEL' : 'VARIÁVEIS'}
                    </span>
                )}
            </div>
            {['APPROVED', 'READY'].includes(template.status) && (
                <div className="col-span-2 min-w-0 sm:pl-15">
                    <div className="relative z-10 w-full sm:max-w-72">
                        <PillMultiSelect
                            label="Usar em"
                            ariaLabel={`Uso do template ${template.name}`}
                            name={`template-usage-${template.id}`}
                            values={selectedUsages}
                            disabled={pending}
                            placeholder="Nenhum uso"
                            className={FILTER_PILL_CLASS}
                            options={usageOptions}
                            onChange={next => {
                                const added = next.find(
                                    value => !selectedUsages.includes(value as TemplateUsage),
                                );
                                const removed = selectedUsages.find(value => !next.includes(value));
                                if (added) onBind(added as TemplateUsage, true);
                                else if (removed) onBind(removed, false);
                            }}
                        />
                    </div>
                </div>
            )}
        </article>
    );
}
