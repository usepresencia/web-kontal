'use client';

import { loadReminderTemplatesAction } from '@/actions/reminders';
import { cn } from '@/lib/_utils/cn';
import type { ReminderRule, ReminderTemplate, ReminderTiming } from '@/lib/api/schemas/reminder';
import { ChevronDown } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ruleLabel, ruleSummary } from '../_utils/reminder-labels';

const TIMING_OPTIONS: { value: ReminderTiming; label: string }[] = [
    { value: 'BEFORE', label: 'antes do vencimento' },
    { value: 'ON_DUE', label: 'no dia do vencimento' },
    { value: 'AFTER', label: 'depois do vencimento' },
];

export type RuleChange = {
    timing?: ReminderTiming;
    days?: number;
    isActive?: boolean;
    templateId?: string | null;
};

/** Regra de lembrete: resumo recolhido e, aberta, a frase "Avisar [3] dias [antes do vencimento]". */
export function ReminderRuleCard({
    rule,
    position,
    expanded,
    busy,
    onToggle,
    onChange,
    onRemove,
}: {
    rule: ReminderRule;
    position: number;
    expanded: boolean;
    busy: boolean;
    onToggle: () => void;
    onChange: (change: RuleChange) => void;
    onRemove: () => void;
}) {
    const [days, setDays] = useState(String(rule.days));
    const [templates, setTemplates] = useState<ReminderTemplate[]>([]);
    useEffect(() => {
        if (!expanded) return;
        let active = true;
        loadReminderTemplatesAction(rule.timing)
            .then(list => active && setTemplates(list))
            .catch(() => active && setTemplates([]));
        return () => {
            active = false;
        };
    }, [expanded, rule.timing]);
    const [templateId, setTemplateId] = useState(rule.templateId);
    useEffect(() => setTemplateId(rule.templateId), [rule.templateId]);
    const chosen = templates.find(template => template.id === templateId);
    const panelId = `reminder-rule-${rule.id}`;
    const commitDays = () => {
        const next = Math.min(30, Math.max(1, Number(days) || 1));
        setDays(String(next));
        if (next !== rule.days) onChange({ timing: rule.timing, days: next });
    };
    return (
        <div className="bg-background min-w-0 rounded-2xl">
            <div className="flex items-center gap-2 p-4">
                <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={onToggle}
                    className="focus-visible:ring-ring flex min-w-0 flex-1 items-center gap-2 rounded-xl text-left focus-visible:ring-2 focus-visible:outline-none"
                >
                    <span className="bg-card text-muted-foreground flex size-7 shrink-0 items-center justify-center rounded-xl text-xs font-medium shadow-sm">
                        {position}
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="text-foreground block truncate text-xs font-semibold">
                            {ruleLabel(rule)}
                        </span>
                        <span className="text-muted-foreground block truncate text-xs">
                            {ruleSummary(rule)}
                        </span>
                    </span>
                    <ChevronDown
                        className={cn(
                            'text-muted-foreground size-4 shrink-0 transition-transform',
                            expanded && 'rotate-180',
                        )}
                        aria-hidden="true"
                    />
                </button>
                <button
                    type="button"
                    role="switch"
                    aria-checked={rule.isActive}
                    aria-label={`Regra ${position} ativa`}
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
            {expanded && (
                <div id={panelId} className="min-w-0 space-y-3 px-4 pb-4">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
                        <span>Avisar</span>
                        {rule.timing !== 'ON_DUE' && (
                            <>
                                <input
                                    type="number"
                                    min={1}
                                    max={30}
                                    aria-label="Dias"
                                    value={days}
                                    disabled={busy}
                                    onChange={event => setDays(event.target.value)}
                                    onBlur={commitDays}
                                    className="bg-card focus-visible:ring-ring h-10 w-16 rounded-full px-3 text-center text-sm outline-none focus-visible:ring-2"
                                />
                                <span>dias</span>
                            </>
                        )}
                        <select
                            aria-label="Momento"
                            value={rule.timing}
                            disabled={busy}
                            onChange={event => {
                                const timing = event.target.value as ReminderTiming;
                                onChange({
                                    timing,
                                    days: timing === 'ON_DUE' ? 0 : Math.max(1, rule.days),
                                });
                            }}
                            className="bg-card focus-visible:ring-ring h-10 rounded-full px-4 text-sm outline-none focus-visible:ring-2"
                        >
                            {TIMING_OPTIONS.map(option => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="space-y-1">
                        <label
                            htmlFor={`${panelId}-template`}
                            className="text-muted-foreground block pl-1 text-xs font-medium"
                        >
                            Template da mensagem
                        </label>
                        <select
                            id={`${panelId}-template`}
                            value={templateId ?? ''}
                            disabled={busy}
                            onChange={event => {
                                const next = event.target.value || null;
                                setTemplateId(next);
                                onChange({ templateId: next });
                            }}
                            className="bg-card focus-visible:ring-ring h-10 w-full rounded-full px-4 text-sm outline-none focus-visible:ring-2"
                        >
                            <option value="">Template padrão</option>
                            {templates.map(template => (
                                <option key={template.id} value={template.id}>
                                    {template.name}
                                </option>
                            ))}
                        </select>
                        {chosen && (
                            <p className="bg-card text-muted-foreground rounded-xl p-3 text-xs">
                                {chosen.bodyText}
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        disabled={busy}
                        onClick={onRemove}
                        className="text-destructive focus-visible:ring-ring rounded text-xs font-semibold focus-visible:ring-2 focus-visible:outline-none"
                    >
                        Remover regra
                    </button>
                </div>
            )}
        </div>
    );
}
