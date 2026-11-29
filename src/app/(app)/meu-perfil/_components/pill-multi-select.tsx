'use client';

import { FieldError, PILL_CLASS } from '@/lib/_components/pill-fields';
import { Popover, PopoverContent, PopoverTrigger } from '@/lib/_components/ui/popover';
import { cn } from '@/lib/_utils/cn';
import { Check, ChevronDown } from 'lucide-react';
import { useState } from 'react';

type PillMultiSelectProps = {
    label: string;
    name: string;
    values: string[];
    onChange: (values: string[]) => void;
    /** Opção desabilitada só pode ser desmarcada, nunca marcada. */
    options: { value: string; label: string; disabled?: boolean }[];
    placeholder?: string;
    errors?: string[];
    className?: string;
    /** Nome acessível do campo, quando o rótulo visível não basta. */
    ariaLabel?: string;
    disabled?: boolean;
};

/** Seleção em pílula com lista de caixas de seleção, para escolher vários valores sem fechar a lista. */
export function PillMultiSelect({
    label,
    name,
    values,
    onChange,
    options,
    placeholder = 'Selecione',
    errors,
    className,
    ariaLabel,
    disabled,
}: PillMultiSelectProps) {
    const [open, setOpen] = useState(false);
    const chosen = options.filter(option => values.includes(option.value));
    const toggle = (value: string) =>
        onChange(
            values.includes(value) ? values.filter(item => item !== value) : [...values, value],
        );

    return (
        <div className="min-w-0">
            <span className="text-muted-foreground mb-1 block pl-4 text-xs font-medium">
                {label}
            </span>
            {values.map(value => (
                <input key={value} type="hidden" name={name} value={value} />
            ))}
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <button
                        type="button"
                        aria-label={ariaLabel ?? label}
                        aria-haspopup="listbox"
                        disabled={disabled}
                        className={cn(
                            PILL_CLASS,
                            'flex w-full items-center justify-between gap-2',
                            className,
                        )}
                    >
                        <span
                            className={cn(
                                'min-w-0 flex-1 truncate text-left',
                                chosen.length === 0 && 'text-muted-foreground',
                            )}
                        >
                            {chosen.length
                                ? chosen.map(option => option.label).join(', ')
                                : placeholder}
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
                    className="w-(--radix-popover-trigger-width) border-0 p-1.5 shadow-sm"
                    role="listbox"
                    aria-label={label}
                    aria-multiselectable="true"
                >
                    {options.map(option => {
                        const checked = values.includes(option.value);
                        return (
                            <button
                                key={option.value}
                                type="button"
                                role="checkbox"
                                aria-checked={checked}
                                disabled={option.disabled && !checked}
                                onClick={() => toggle(option.value)}
                                className="hover:bg-muted/50 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <span
                                    className={cn(
                                        'flex size-4 shrink-0 items-center justify-center rounded border',
                                        checked
                                            ? 'bg-primary border-primary text-primary-foreground'
                                            : 'border-input bg-card',
                                    )}
                                    aria-hidden="true"
                                >
                                    {checked && <Check className="size-3" />}
                                </span>
                                {option.label}
                            </button>
                        );
                    })}
                </PopoverContent>
            </Popover>
            <FieldError errors={errors} />
        </div>
    );
}
