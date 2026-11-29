'use client';

import { FILTER_PILL_CLASS } from '@/lib/_components/filter-field';
import { Pagination } from '@/lib/_components/pagination';
import { Popover, PopoverContent, PopoverTrigger } from '@/lib/_components/ui/popover';
import { cn } from '@/lib/_utils/cn';
import { VARIABLE_FIELD_LABELS, type TemplateVariable } from '@/lib/api/schemas/whatsapp-template';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { FieldPicker } from './whatsapp-template-variable-field-picker';

const SNIPPET_RADIUS = 14;
const PAGE_SIZE = 3;

/** Resumo do preenchimento mostrado no cabeçalho recolhido. */
function summary(variable: TemplateVariable): string {
    if (variable.source === 'FIXED')
        return variable.value ? `Valor fixo: “${variable.value}”` : 'Valor fixo não preenchido';
    if (variable.source === 'MANUAL') return 'Nenhum campo escolhido';
    return VARIABLE_FIELD_LABELS[variable.source];
}

/** Trecho do corpo ao redor da variável, para identificar de qual delas se trata. */
function snippet(body: string, number: number): string {
    const token = `{{${number}}}`;
    const at = body.indexOf(token);
    if (at < 0) return token;
    const start = Math.max(0, at - SNIPPET_RADIUS);
    const end = Math.min(body.length, at + token.length + SNIPPET_RADIUS);
    return `${start > 0 ? '…' : ''}${body.slice(start, end).replace(/\s+/g, ' ')}${end < body.length ? '…' : ''}`;
}

/** Escolha entre buscar o valor no Kontal ou escrever um texto fixo. */
function ModeToggle({
    number,
    fixed,
    onChange,
}: {
    number: number;
    fixed: boolean;
    onChange: (fixed: boolean) => void;
}) {
    return (
        <div
            role="radiogroup"
            aria-label={`Origem da variável ${number}`}
            className="bg-card flex w-full gap-0.5 rounded-full p-0.5 text-xs shadow-sm"
        >
            {[
                { value: false, label: 'Buscar no Kontal' },
                { value: true, label: 'Valor fixo' },
            ].map(option => (
                <button
                    key={option.label}
                    type="button"
                    role="radio"
                    aria-checked={fixed === option.value}
                    onClick={() => onChange(option.value)}
                    className={cn(
                        'focus-visible:ring-ring flex-1 rounded-full px-3 py-1.5 font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:outline-none',
                        fixed === option.value
                            ? 'bg-primary text-card'
                            : 'text-muted-foreground hover:text-foreground',
                    )}
                >
                    {option.label}
                </button>
            ))}
        </div>
    );
}

function VariableRow({
    number,
    body,
    variable,
    expanded,
    onToggle,
    onChange,
}: {
    number: number;
    body: string;
    variable: TemplateVariable;
    expanded: boolean;
    onToggle: () => void;
    onChange: (variable: TemplateVariable) => void;
}) {
    const fixed = variable.source === 'FIXED';
    const field =
        variable.source !== 'MANUAL' && variable.source !== 'FIXED' ? variable.source : null;
    return (
        <fieldset className="bg-background min-w-0 rounded-2xl">
            <legend className="sr-only">Variável {`{{${number}}}`}</legend>
            <button
                type="button"
                aria-expanded={expanded}
                aria-controls={`variable-panel-${number}`}
                onClick={onToggle}
                className="focus-visible:ring-ring flex w-full min-w-0 items-center gap-2 rounded-2xl p-4 text-left focus-visible:ring-2 focus-visible:outline-none"
            >
                <span className="bg-card text-muted-foreground flex size-7 shrink-0 items-center justify-center rounded-xl text-xs font-medium shadow-sm">
                    {number}
                </span>
                <span className="min-w-0 flex-1">
                    <span className="text-muted-foreground block truncate text-xs">
                        “{snippet(body, number)}”
                    </span>
                    <span className="text-foreground block truncate text-xs font-semibold">
                        {summary(variable)}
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
            {expanded && (
                <div id={`variable-panel-${number}`} className="min-w-0 space-y-3 px-4 pb-4">
                    <ModeToggle
                        number={number}
                        fixed={fixed}
                        onChange={nextFixed =>
                            onChange(
                                nextFixed
                                    ? { source: 'FIXED', value: variable.value ?? '' }
                                    : { source: 'MANUAL', fallback: variable.fallback },
                            )
                        }
                    />
                    {fixed ? (
                        <input
                            aria-label="Valor"
                            name={`variable-value-${number}`}
                            placeholder="Valor"
                            value={variable.value ?? ''}
                            onChange={event =>
                                onChange({ source: 'FIXED', value: event.target.value })
                            }
                            maxLength={1024}
                            required
                            className={cn(
                                FILTER_PILL_CLASS,
                                'placeholder:text-muted-foreground focus-visible:ring-ring w-full text-sm outline-none focus-visible:ring-2',
                            )}
                        />
                    ) : (
                        <>
                            <FieldPicker
                                number={number}
                                field={field}
                                onPick={picked =>
                                    onChange({ source: picked, fallback: variable.fallback })
                                }
                                onClear={() =>
                                    onChange({ source: 'MANUAL', fallback: variable.fallback })
                                }
                            />
                            <p className="text-muted-foreground flex items-center gap-1 pl-1 text-[11px] whitespace-nowrap">
                                <span className="shrink-0">
                                    Em caso de variável ausente ou vazia, usar o
                                </span>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <button
                                            type="button"
                                            className="text-foreground focus-visible:ring-ring shrink-0 rounded font-semibold focus-visible:ring-2 focus-visible:outline-none"
                                        >
                                            valor alternativo.
                                        </button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-64 space-y-1 border-0 p-3 shadow-sm">
                                        <label
                                            htmlFor={`variable-fallback-${number}`}
                                            className="text-muted-foreground block pl-4 text-xs font-medium"
                                        >
                                            Valor alternativo
                                        </label>
                                        <input
                                            id={`variable-fallback-${number}`}
                                            autoFocus
                                            value={variable.fallback ?? ''}
                                            onChange={event =>
                                                onChange({
                                                    ...variable,
                                                    fallback: event.target.value || null,
                                                })
                                            }
                                            maxLength={1024}
                                            className="bg-background focus-visible:ring-ring h-10 w-full rounded-full border-0 px-4 text-sm outline-none focus-visible:ring-2"
                                        />
                                    </PopoverContent>
                                </Popover>
                                {variable.fallback && (
                                    <span className="text-foreground min-w-0 truncate">
                                        : “{variable.fallback}”
                                    </span>
                                )}
                            </p>
                        </>
                    )}
                </div>
            )}
        </fieldset>
    );
}

/** Mapeamento de cada variável do corpo: campo do Kontal ou texto fixo, com valor alternativo. */
export function WhatsAppTemplateVariableMapping({
    body,
    variables,
    mappings,
    onChange,
}: {
    body: string;
    variables: number[];
    mappings: Record<number, TemplateVariable>;
    onChange: (number: number, variable: TemplateVariable) => void;
}) {
    const [expanded, setExpanded] = useState<number | null>(variables[0] ?? null);
    const [page, setPage] = useState(1);
    if (variables.length === 0) return null;
    const lastPage = Math.max(1, Math.ceil(variables.length / PAGE_SIZE));
    const current = Math.min(page, lastPage);
    const visible = variables.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
    return (
        <section aria-label="Mapeamento das variáveis" className="space-y-3">
            <h3 className="text-muted-foreground text-xs font-medium uppercase">
                Preenchimento das variáveis
            </h3>
            {visible.map(number => (
                <VariableRow
                    key={number}
                    number={number}
                    body={body}
                    variable={mappings[number] ?? { source: 'MANUAL' }}
                    expanded={expanded === number}
                    onToggle={() => setExpanded(open => (open === number ? null : number))}
                    onChange={variable => onChange(number, variable)}
                />
            ))}
            {variables.length > PAGE_SIZE && (
                <Pagination
                    page={current}
                    pageSize={PAGE_SIZE}
                    total={variables.length}
                    onPageChange={next => {
                        setPage(next);
                        setExpanded(variables[(next - 1) * PAGE_SIZE] ?? null);
                    }}
                />
            )}
        </section>
    );
}
