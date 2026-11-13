'use client';

import { deleteReminderRuleAction, saveReminderRuleAction } from '@/actions/reminders';
import { Pagination } from '@/lib/_components/pagination';
import { Button } from '@/lib/_components/ui/button';
import { notify } from '@/lib/_utils/notify';
import type { ReminderKind, ReminderRule } from '@/lib/api/schemas/reminder';
import { Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { ReminderRuleCard, type RuleChange } from './reminder-rule-card';

const PAGE_SIZE = 3;
const MAX_RULES = 5;

function RuleColumn({
    kind,
    title,
    recipient,
    rules,
}: {
    kind: ReminderKind;
    title: string;
    recipient: string;
    rules: ReminderRule[];
}) {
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
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h3 className="font-display text-base font-semibold">{title}</h3>
                    <p className="text-muted-foreground mt-0.5 text-xs">{recipient}</p>
                </div>
                <Button
                    type="button"
                    variant="cancel"
                    size="action"
                    disabled={pending || rules.length >= MAX_RULES}
                    onClick={() => {
                        awaiting.current = true;
                        run(() => saveReminderRuleAction({ kind, timing: 'BEFORE', days: 1 }));
                    }}
                >
                    <Plus className="size-4" />
                    <span>+ Adicionar regra</span>
                </Button>
            </div>
            <div className="space-y-2">
                {rules.slice(first, first + PAGE_SIZE).map((rule, offset) => (
                    <ReminderRuleCard
                        key={`${rule.id}-${rule.timing}-${rule.days}`}
                        rule={rule}
                        position={first + offset + 1}
                        expanded={expanded === rule.id}
                        busy={pending}
                        onToggle={() => setExpanded(open => (open === rule.id ? null : rule.id))}
                        onChange={(change: RuleChange) =>
                            run(() => saveReminderRuleAction({ id: rule.id, ...change }))
                        }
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
        </section>
    );
}

/** Regras de lembrete de vencimento da empresa, uma coluna por tipo de conta. */
export function ReminderRulesPanel({ rules }: { rules: ReminderRule[] }) {
    return (
        <div className="grid gap-4 md:grid-cols-2">
            <RuleColumn
                kind="PAYABLE"
                title="Contas a pagar"
                recipient="Quem recebe: você, dono da empresa"
                rules={rules.filter(rule => rule.kind === 'PAYABLE')}
            />
            <RuleColumn
                kind="RECEIVABLE"
                title="Contas a receber"
                recipient="Quem recebe: a contraparte do título"
                rules={rules.filter(rule => rule.kind === 'RECEIVABLE')}
            />
        </div>
    );
}
