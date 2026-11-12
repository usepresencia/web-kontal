'use client';

import { FieldError, PILL_CLASS } from '@/lib/_components/pill-fields';
import { Popover, PopoverContent, PopoverTrigger } from '@/lib/_components/ui/popover';
import { cn } from '@/lib/_utils/cn';
import { Check, ChevronDown } from 'lucide-react';
import { type ReactNode, useState } from 'react';

const normalize = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

type ComboboxOption = {
    value: string;
    label: ReactNode;
    /** Texto usado na busca (nome, código etc.); por padrão, o próprio `label` quando é string. */
    searchText?: string;
    /** Recuo em px só na lista aberta (ex.: nível na árvore do plano de contas); não afeta o valor selecionado. */
    indent?: number;
    /** Mostra a opção, mas não permite escolhê-la. */
    disabled?: boolean;
};

type PillComboboxProps = {
    label: string;
    name: string;
    value: string;
    onChange: (value: string) => void;
    options: ComboboxOption[];
    placeholder?: string;
    /** Permite escolher "Nenhum" (valor vazio). */
    allowEmpty?: boolean;
    /** Texto da opção vazia (padrão "Nenhum"). */
    emptyLabel?: string;
    errors?: string[];
    /** Classes extras do botão do dropdown (ex.: a pílula clara dos filtros). */
    className?: string;
    searchPlaceholder?: string;
    /** Esconde o campo de busca, para listas curtas. */
    searchable?: boolean;
    /** Rótulo de acessibilidade do botão, quando difere do rótulo visual. */
    ariaLabel?: string;
    disabled?: boolean;
};

/** Seleção em pílula com busca por texto, para listas longas (ex.: contas, clientes). */
export function PillCombobox({
    label,
    name,
    value,
    onChange,
    options,
    placeholder = 'Selecione',
    allowEmpty = false,
    emptyLabel = 'Nenhum',
    errors,
    className,
    searchPlaceholder = 'Buscar por nome ou código…',
    searchable = true,
    ariaLabel,
    disabled = false,
}: PillComboboxProps) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const selected = options.find(option => option.value === value);
    const term = normalize(query.trim());
    const filtered =
        term === ''
            ? options
            : options.filter(option =>
                  normalize(
                      option.searchText ?? (typeof option.label === 'string' ? option.label : ''),
                  ).includes(term),
              );

    const choose = (next: string) => {
        onChange(next);
        setOpen(false);
        setQuery('');
    };

    return (
        <div className="min-w-0">
            <span className="text-muted-foreground mb-1 block pl-4 text-xs font-medium">
                {label}
            </span>
            <input type="hidden" name={name} value={value} />
            <Popover
                open={open}
                onOpenChange={next => {
                    setOpen(next);
                    if (!next) setQuery('');
                }}
            >
                <PopoverTrigger asChild>
                    <button
                        type="button"
                        aria-label={ariaLabel ?? label}
                        aria-haspopup="listbox"
                        disabled={disabled}
                        className={cn(
                            PILL_CLASS,
                            'flex w-full items-center justify-between gap-2 disabled:opacity-50',
                            className,
                        )}
                    >
                        <span
                            className={cn(
                                'min-w-0 flex-1 truncate text-left',
                                !selected && 'text-muted-foreground',
                            )}
                        >
                            {selected ? selected.label : placeholder}
                        </span>
                        <ChevronDown
                            className={cn(
                                'size-4 shrink-0 transition-transform',
                                open && 'rotate-180',
                            )}
                            aria-hidden="true"
                        />
                    </button>
                </PopoverTrigger>
                <PopoverContent
                    className="w-(--radix-popover-trigger-width) border-0 p-0 shadow-sm"
                    role="listbox"
                    aria-label={label}
                >
                    {searchable && (
                        <>
                            <div className="p-1.5">
                                <input
                                    autoFocus
                                    value={query}
                                    onChange={event => setQuery(event.target.value)}
                                    placeholder={searchPlaceholder}
                                    className="placeholder:text-muted-foreground w-full rounded-md px-2 py-1.5 text-sm outline-none"
                                />
                            </div>
                            <div
                                role="separator"
                                className="via-border h-px bg-linear-to-r from-transparent to-transparent"
                            />
                        </>
                    )}
                    <div className="max-h-60 space-y-0.5 overflow-y-auto p-1.5">
                        {allowEmpty && (
                            <button
                                type="button"
                                role="option"
                                aria-selected={value === ''}
                                onClick={() => choose('')}
                                className="hover:bg-muted/50 flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm"
                            >
                                <span className="truncate">{emptyLabel}</span>
                                {value === '' && (
                                    <Check className="size-4 shrink-0" aria-hidden="true" />
                                )}
                            </button>
                        )}
                        {filtered.length === 0 ? (
                            <p className="text-muted-foreground px-3 py-2 text-sm">
                                Nenhum resultado
                            </p>
                        ) : (
                            filtered.map(option => (
                                <button
                                    key={option.value}
                                    type="button"
                                    role="option"
                                    aria-selected={option.value === value}
                                    disabled={option.disabled}
                                    onClick={() => choose(option.value)}
                                    className="hover:bg-muted/50 flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm disabled:pointer-events-none disabled:opacity-50"
                                    style={
                                        option.indent
                                            ? { paddingLeft: 12 + option.indent }
                                            : undefined
                                    }
                                >
                                    <span className="min-w-0 flex-1 truncate">{option.label}</span>
                                    {option.value === value && (
                                        <Check className="size-4 shrink-0" aria-hidden="true" />
                                    )}
                                </button>
                            ))
                        )}
                    </div>
                </PopoverContent>
            </Popover>
            <FieldError errors={errors} />
        </div>
    );
}
