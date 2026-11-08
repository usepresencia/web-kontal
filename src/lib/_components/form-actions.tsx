import { cn } from '@/lib/_utils/cn';
import type { ReactNode } from 'react';

/** No perfil, a barra se ancora ao painel externo à área de rolagem. */
export function FormActions({ children, fixed = false }: { children: ReactNode; fixed?: boolean }) {
    return (
        <div
            role="group"
            aria-label="Ações do formulário"
            className={cn(
                'flex flex-wrap items-center justify-end gap-2 sm:gap-3',
                fixed &&
                    'bg-card/95 shadow-primary/10 absolute inset-x-0 bottom-0 z-20 px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-[0_-4px_12px_-4px] backdrop-blur-md sm:px-6 lg:px-8 print:static print:shadow-none',
            )}
        >
            {children}
        </div>
    );
}
