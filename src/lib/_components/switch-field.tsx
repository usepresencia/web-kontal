'use client';

import { cn } from '@/lib/_utils/cn';

/** Interruptor do projeto (o mesmo das regras de lembrete), para ligar e desligar uma opção. */
export function SwitchField({
    checked,
    onChange,
    label,
    disabled,
}: {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label: string;
    disabled?: boolean;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            disabled={disabled}
            onClick={() => onChange(!checked)}
            className={cn(
                'focus-visible:ring-ring relative h-[22px] w-[38px] shrink-0 rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-60',
                checked ? 'bg-primary' : 'bg-border',
            )}
        >
            <span
                className={cn(
                    'absolute top-[3px] left-[3px] size-4 rounded-full transition-transform',
                    checked ? 'bg-accent translate-x-4' : 'bg-card translate-x-0',
                )}
            />
        </button>
    );
}
