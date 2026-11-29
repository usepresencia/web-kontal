'use client';

import { FILTER_PILL_CLASS } from '@/lib/_components/filter-field';
import { Popover, PopoverAnchor, PopoverContent } from '@/lib/_components/ui/popover';
import { cn } from '@/lib/_utils/cn';
import {
    VARIABLE_FIELD_GROUPS,
    VARIABLE_FIELD_LABELS,
    type VariableField,
} from '@/lib/api/schemas/whatsapp-template';
import { ChevronDown, UserRound, X } from 'lucide-react';
import { useId, useRef, useState } from 'react';

const toOptions = (groups: readonly { label: string; fields: readonly VariableField[] }[]) =>
    groups.map(group => ({
        label: group.label,
        options: group.fields.map(field => ({ value: field, label: VARIABLE_FIELD_LABELS[field] })),
    }));
const FIELD_GROUPS = toOptions(VARIABLE_FIELD_GROUPS);

const normalize = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Input digitável do campo do Kontal: filtra em tempo real as categorias e variáveis do dropdown. */
export function FieldPicker({
    number,
    field,
    onPick,
    onClear,
    groups: allowed,
    label,
    fixedValue,
}: {
    number: number;
    field: VariableField | null;
    onPick: (field: VariableField) => void;
    onClear: () => void;
    /** Grupos oferecidos; por padrão, todos os campos do Kontal. */
    groups?: readonly { label: string; fields: readonly VariableField[] }[];
    /** Nome acessível do campo; por padrão, "Campo da variável N". */
    label?: string;
    /** Texto fixo, não editável, mostrado no campo no lugar da busca. */
    fixedValue?: string;
}) {
    const listId = useId();
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
    const anchor = useRef<HTMLDivElement>(null);
    const input = useRef<HTMLInputElement>(null);
    const term = normalize(query.trim());
    const groups = (allowed ? toOptions(allowed) : FIELD_GROUPS)
        .map(group => ({
            ...group,
            options: group.options.filter(option => normalize(option.label).includes(term)),
        }))
        .filter(group => group.options.length > 0);

    const close = () => {
        setOpen(false);
        setQuery('');
    };
    const toggle = () => {
        if (open) close();
        else {
            setOpen(true);
            input.current?.focus();
        }
    };
    const clear = () => {
        if (query) setQuery('');
        else onClear();
        input.current?.focus();
    };
    const pick = (value: string) => {
        onPick(value as VariableField);
        close();
    };

    return (
        <Popover
            open={open}
            onOpenChange={next => {
                if (!next) close();
            }}
        >
            <PopoverAnchor asChild>
                <div
                    ref={anchor}
                    onClick={toggle}
                    className="flex cursor-pointer items-center gap-3"
                >
                    <div
                        className={cn(FILTER_PILL_CLASS, 'flex min-w-0 flex-1 items-center gap-2')}
                    >
                        <UserRound className="text-primary size-4 shrink-0" aria-hidden="true" />
                        <input
                            ref={input}
                            role="combobox"
                            aria-label={label ?? `Campo da variável ${number}`}
                            readOnly={fixedValue !== undefined}
                            aria-expanded={open}
                            aria-controls={listId}
                            aria-haspopup="listbox"
                            placeholder="Nenhum campo escolhido"
                            value={
                                fixedValue ??
                                (open ? query : field ? VARIABLE_FIELD_LABELS[field] : '')
                            }
                            onChange={event => {
                                setQuery(event.target.value);
                                setOpen(true);
                            }}
                            onKeyDown={event => {
                                if (event.key === 'Enter' && groups[0]) {
                                    event.preventDefault();
                                    pick(groups[0].options[0].value);
                                }
                                if (event.key === 'ArrowDown') setOpen(true);
                            }}
                            className="placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent text-sm outline-none"
                        />
                        {fixedValue === undefined && open && (query || field) && (
                            <button
                                type="button"
                                aria-label="Limpar campo"
                                onMouseDown={event => event.preventDefault()}
                                onClick={event => {
                                    event.stopPropagation();
                                    clear();
                                }}
                                className="text-muted-foreground hover:text-foreground focus-visible:ring-ring shrink-0 rounded-full p-0.5 focus-visible:ring-2 focus-visible:outline-none"
                            >
                                <X className="size-4" aria-hidden="true" />
                            </button>
                        )}
                        <ChevronDown
                            className={cn(
                                'text-muted-foreground size-4 shrink-0 transition-transform',
                                open && 'rotate-180',
                            )}
                            aria-hidden="true"
                        />
                    </div>
                    <button
                        type="button"
                        className="text-primary focus-visible:ring-ring shrink-0 rounded pr-1 text-sm font-medium focus-visible:ring-2 focus-visible:outline-none"
                    >
                        {field ? 'Trocar campo' : 'Escolher campo'}
                    </button>
                </div>
            </PopoverAnchor>
            <PopoverContent
                id={listId}
                className="w-(--radix-popover-trigger-width) border-0 p-0 shadow-sm"
                aria-label="Campos do Kontal"
                onOpenAutoFocus={event => event.preventDefault()}
                onInteractOutside={event => {
                    if (anchor.current?.contains(event.target as Node)) event.preventDefault();
                }}
            >
                <div className="max-h-52 space-y-2 overflow-y-auto p-2.5">
                    {groups.length === 0 && (
                        <p className="text-muted-foreground text-xs">Nenhum resultado</p>
                    )}
                    {groups.map(group => {
                        const expanded = term !== '' || !collapsed[group.label];
                        return (
                            <div key={group.label}>
                                <button
                                    type="button"
                                    aria-expanded={expanded}
                                    onClick={() =>
                                        setCollapsed(current => ({
                                            ...current,
                                            [group.label]: expanded,
                                        }))
                                    }
                                    className="text-muted-foreground flex w-full items-center justify-between text-[11px] font-semibold uppercase"
                                >
                                    {group.label}
                                    <ChevronDown
                                        className={cn(
                                            'size-3.5 transition-transform',
                                            expanded && 'rotate-180',
                                        )}
                                        aria-hidden="true"
                                    />
                                </button>
                                {expanded && (
                                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                                        {group.options.map(option => (
                                            <button
                                                key={option.value}
                                                type="button"
                                                aria-pressed={option.value === field}
                                                onClick={() => pick(option.value)}
                                                className={cn(
                                                    'focus-visible:ring-ring rounded-full px-2.5 py-0.5 text-xs transition-colors focus-visible:ring-2 focus-visible:outline-none',
                                                    option.value === field
                                                        ? 'bg-primary text-card'
                                                        : 'bg-primary/10 text-primary hover:bg-primary/20',
                                                )}
                                            >
                                                {option.label}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </PopoverContent>
        </Popover>
    );
}
