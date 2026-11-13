'use client';

import { ASAAS_METHOD_LABELS, ASAAS_METHODS } from '@/lib/_utils/asaas-labels';
import { cn } from '@/lib/_utils/cn';
import type { AsaasMethod } from '@/lib/api/schemas/asaas';
import { Check } from 'lucide-react';

/** Escolha dos meios de pagamento aceitos (PIX, boleto, cartão) no estilo de checkbox do projeto. */
export function AsaasMethodCheckboxes({
    value,
    onChange,
    allowed = ASAAS_METHODS,
    disabled,
}: {
    value: AsaasMethod[];
    onChange: (next: AsaasMethod[]) => void;
    /** Meios que podem ser marcados; os demais não aparecem. */
    allowed?: AsaasMethod[];
    disabled?: boolean;
}) {
    return (
        <div role="group" aria-label="Meios de pagamento" className="flex flex-wrap gap-2">
            {ASAAS_METHODS.filter(method => allowed.includes(method)).map(method => {
                const on = value.includes(method);
                return (
                    <button
                        key={method}
                        type="button"
                        role="checkbox"
                        aria-checked={on}
                        disabled={disabled}
                        onClick={() =>
                            onChange(
                                on ? value.filter(item => item !== method) : [...value, method],
                            )
                        }
                        className="bg-background focus-visible:ring-ring flex items-center gap-3 rounded-2xl px-4 py-3 text-left outline-none focus-visible:ring-2 disabled:opacity-60"
                    >
                        <span
                            className={cn(
                                'flex size-4 shrink-0 items-center justify-center rounded border',
                                on
                                    ? 'bg-primary border-primary text-primary-foreground'
                                    : 'border-input bg-card',
                            )}
                            aria-hidden="true"
                        >
                            {on && <Check className="size-3" />}
                        </span>
                        <span className="text-sm font-semibold">{ASAAS_METHOD_LABELS[method]}</span>
                    </button>
                );
            })}
        </div>
    );
}
