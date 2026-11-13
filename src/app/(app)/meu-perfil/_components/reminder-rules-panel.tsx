'use client';

import {
    deleteReminderRuleAction,
    saveEventRuleAction,
    saveReminderRuleAction,
} from '@/actions/reminders';
import { Pagination } from '@/lib/_components/pagination';
import { Button } from '@/lib/_components/ui/button';
import { cn } from '@/lib/_utils/cn';
import { notify } from '@/lib/_utils/notify';
import type { EventRule, ReminderKind, ReminderRule } from '@/lib/api/schemas/reminder';
import { ChevronDown, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { isWhatsAppDevMode } from '../_utils/whatsapp-preview';
import { EventRuleRow, type EventRuleChange } from './event-rule-row';
import { ReminderRuleCard, type RuleChange } from './reminder-rule-card';

const PAGE_SIZE = 3;
const MAX_RULES = 5;

function RuleColumn({
    kind,
    title,
    recipient,
    rules,
    events,
}: {
    kind: ReminderKind;
    title: string;
    recipient: string;
    rules: ReminderRule[];
    events: EventRule[];
}) {
    const [open, setOpen] = useState(true);
    const router = useRouter();
    const [pending, startTransition] = useTransition();
    const [expanded, setExpanded] = useState<string | null>(rules[0]?.id ?? null);
    const [page, setPage] = useState(1);
    const awaiting = useRef(false);
    const known = useRef(new Set(rules.map(rule => rule.id)));

    useEffect(() => {
        if (awaiting.current) {
            const created = rules.find(rule => !known.current.has(rule.id));
            if (created) {
                awaiting.current = false;
                setExpanded(created.id);
                setPage(Math.floor(rules.indexOf(created) / PAGE_SIZE) + 1);
            }
        }
        known.current = new Set(rules.map(rule => rule.id));
    }, [rules]);

    const run = (work: () => Promise<{ ok: boolean; message?: string }>) =>
        startTransition(async () => {
            const result = await work();
            if (!result.ok) notify('error', result.message ?? 'Não foi possível salvar a regra.');
            router.refresh();
        });

    const pages = Math.max(1, Math.ceil(rules.length / PAGE_SIZE));
    const current = Math.min(page, pages);
    const first = (current - 1) * PAGE_SIZE;

    return (
        <section
            aria-label={title}
            className="bg-card flex min-w-0 flex-col gap-4 rounded-2xl p-5 shadow-sm"
        >
            <div>
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        aria-expanded={open}
                        aria-controls={`reminder-section-${kind}`}
                        onClick={() => setOpen(current => !current)}
                        className="focus-visible:ring-ring flex min-w-0 flex-1 flex-wrap items-center gap-2 rounded-xl text-left focus-visible:ring-2 focus-visible:outline-none"
                    >
                        <span className="font-display text-base font-semibold">{title}</span>
                        <span className="bg-background text-muted-foreground shrink-0 rounded-full px-3 py-1 text-xs font-semibold">
                            {rules.length} {rules.length === 1 ? 'regra' : 'regras'}
                        </span>
                    </button>
                    <button
                        type="button"
                        aria-label={open ? 'Recolher' : 'Expandir'}
                        aria-expanded={open}
                        aria-controls={`reminder-section-${kind}`}
                        onClick={() => setOpen(current => !current)}
                        className="focus-visible:ring-ring -my-1 flex size-8 shrink-0 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:outline-none"
                    >
                        <ChevronDown
                            className={cn(
                                'text-muted-foreground size-4 transition-transform',
                                open && 'rotate-180',
                            )}
                            aria-hidden="true"
                        />
                    </button>
                </div>
                <div className="mt-0.5 flex h-7 items-center justify-between gap-3">
                    <p className="text-muted-foreground min-w-0 text-xs">{recipient}</p>
                    {open && (
                        <Button
                            type="button"
                            variant="cancel"
                            size="action"
                            className="h-7 px-3 sm:px-3"
                            disabled={pending || rules.length >= MAX_RULES}
                            onClick={() => {
                                awaiting.current = true;
                                run(() =>
                                    saveReminderRuleAction({ kind, timing: 'BEFORE', days: 1 }),
                                );
                            }}
                        >
                            <Plus className="size-4" />
                            Adicionar regra
                        </Button>
                    )}
                </div>
            </div>
            {open && (
                <div id={`reminder-section-${kind}`} className="space-y-5">
                    <div className="space-y-2">
                        <h4 className="text-muted-foreground text-xs font-semibold uppercase">
                            Lembretes de vencimento
                        </h4>
                        <div className="space-y-2">
                            {rules.slice(first, first + PAGE_SIZE).map((rule, offset) => (
                                <ReminderRuleCard
                                    key={`${rule.id}-${rule.timing}-${rule.days}`}
                                    rule={rule}
                                    position={first + offset + 1}
                                    expanded={expanded === rule.id}
                                    busy={pending}
                                    onToggle={() =>
                                        setExpanded(open => (open === rule.id ? null : rule.id))
                                    }
                                    onChange={(change: RuleChange) => {
                                        // Os templates da simulação não existem na API: a escolha fica só na tela.
                                        if (
                                            isWhatsAppDevMode() &&
                                            Object.keys(change).join() === 'templateId'
                                        )
                                            return;
                                        run(() =>
                                            saveReminderRuleAction({ id: rule.id, ...change }),
                                        );
                                    }}
                                    onRemove={() => {
                                        setExpanded(null);
                                        run(() => deleteReminderRuleAction(rule.id));
                                    }}
                                />
                            ))}
                        </div>
                        {rules.length > PAGE_SIZE && (
                            <Pagination
                                page={current}
                                pageSize={PAGE_SIZE}
                                total={rules.length}
                                onPageChange={next => {
                                    setPage(next);
                                    setExpanded(rules[(next - 1) * PAGE_SIZE]?.id ?? null);
                                }}
                            />
                        )}
                    </div>
                    {events.length > 0 && (
                        <div className="space-y-2">
                            <h4 className="text-muted-foreground text-xs font-semibold uppercase">
                                Avisos de movimentação
                            </h4>
                            {events.map(event => (
                                <EventRuleRow
                                    key={event.id}
                                    rule={event}
                                    busy={pending}
                                    onChange={(change: EventRuleChange) => {
                                        // Os templates da simulação não existem na API: a escolha fica só na tela.
                                        if (
                                            isWhatsAppDevMode() &&
                                            Object.keys(change).join() === 'templateId'
                                        )
                                            return;
                                        run(() => saveEventRuleAction(event.id, change));
                                    }}
                                />
                            ))}
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}

/** Regras de lembrete de vencimento da empresa, um card expansível por tipo de conta, em duas colunas. */
export function ReminderRulesPanel({
    rules,
    events = [],
}: {
    rules: ReminderRule[];
    events?: EventRule[];
}) {
    return (
        <div className="grid items-start gap-4 md:grid-cols-2">
            <RuleColumn
                kind="PAYABLE"
                title="Contas a pagar"
                recipient="Quem recebe: você, dono da empresa"
                rules={rules.filter(rule => rule.kind === 'PAYABLE')}
                events={events.filter(event => event.kind === 'PAYABLE')}
            />
            <RuleColumn
                kind="RECEIVABLE"
                title="Contas a receber"
                recipient="Quem recebe: o cliente, dono do título"
                rules={rules.filter(rule => rule.kind === 'RECEIVABLE')}
                events={events.filter(event => event.kind === 'RECEIVABLE')}
            />
        </div>
    );
}
