'use client';

import { cn } from '@/lib/_utils/cn';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

export function ShellContent({ children }: { children: ReactNode }) {
    const fullWidth = usePathname() === '/meu-perfil';

    return (
        <main
            className={cn(
                'flex-1 overflow-y-auto print:overflow-visible print:p-0',
                !fullWidth && 'p-6',
            )}
        >
            {fullWidth ? children : <div className="mx-auto w-full max-w-7xl">{children}</div>}
        </main>
    );
}
