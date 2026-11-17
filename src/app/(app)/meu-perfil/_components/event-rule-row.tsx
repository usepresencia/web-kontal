'use client';

import { loadEventTemplatesAction } from '@/actions/reminders';
import { FILTER_PILL_CLASS } from '@/lib/_components/filter-field';
import { PillCombobox } from '@/lib/_components/pill-combobox';
import { cn } from '@/lib/_utils/cn';
import type { EventRule, ReminderTemplate } from '@/lib/api/schemas/reminder';
import { useEffect, useState } from 'react';
import { loadDevReminderTemplates } from '../_utils/reminder-dev-templates';
import { eventHint, eventLabel } from '../_utils/reminder-labels';
import { isWhatsAppDevMode } from '../_utils/whatsapp-preview';
import { TemplateWarnings } from './template-warnings';

export type EventRuleChange = { isActive?: boolean; templateId?: string | null };

/** Aviso de movimentação (título criado, baixa): interruptor e template, sem momento nem dias. */
export function EventRuleRow({
    rule,
    busy,
    onChange,
}: {
    rule: EventRule;
    busy: boolean;
    onChange: (change: EventRuleChange) => void;
}) {
    const label = eventLabel(rule.kind, rule.event);
    const [templates, setTemplates] = useState<ReminderTemplate[]>([]);
    const [templateId, setTemplateId] = useState(rule.templateId);
    useEffect(() => setTemplateId(rule.templateId), [rule.templateId]);
    useEffect(() => {
        let active = true;
        (isWhatsAppDevMode() ? loadDevReminderTemplates() : loadEventTemplatesAction(rule.event))
            .then(list => active && setTemplates(list))
            .catch(() => active && setTemplates([]));
        return () => {
            active = false;
        };
    }, [rule.event]);

    return (
        <div className="bg-background grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-2xl px-4 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,12rem)_auto]">
            <div className="min-w-0">
                <b className="block text-sm">{label}</b>
                <span className="text-muted-foreground block text-xs">
                    {eventHint(rule.kind, rule.event)}
                </span>
            </div>
            <div className="order-last col-span-2 sm:order-none sm:col-span-1">
                <PillCombobox
                    label="Template"
                    ariaLabel={`Template de ${label}`}
                    name={`event-template-${rule.id}`}
                    value={templateId ?? ''}
                    disabled={busy}
                    allowEmpty
                    emptyLabel="Template padrão"
                    placeholder="Template padrão"
                    searchPlaceholder="Buscar template…"
                    options={templates.map(template => ({
                        value: template.id,
                        label: template.name,
                    }))}
                    onChange={value => {
                        const next = value || null;
                        setTemplateId(next);
                        onChange({ templateId: next });
                    }}
                    className={FILTER_PILL_CLASS}
                />
                <TemplateWarnings
                    warnings={templates.find(template => template.id === templateId)?.warnings}
                />
            </div>
            <button
                type="button"
                role="switch"
                aria-checked={rule.isActive}
                aria-label={label}
                disabled={busy}
                onClick={() => onChange({ isActive: !rule.isActive })}
                className={cn(
                    'focus-visible:ring-ring relative h-[22px] w-[38px] shrink-0 rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none',
                    rule.isActive ? 'bg-primary' : 'bg-border',
                )}
            >
                <span
                    className={cn(
                        'absolute top-[3px] left-[3px] size-4 rounded-full transition-transform',
                        rule.isActive ? 'bg-accent translate-x-4' : 'bg-card translate-x-0',
                    )}
                />
            </button>
        </div>
    );
}
