import { cn } from '@/lib/_utils/cn';

/** No escopo container, o ancestral posicionado delimita a camada de loading. */
export function LoadingOverlay({
    isLoading,
    message = 'Carregando…',
    scope = 'page',
}: {
    isLoading: boolean;
    message?: string;
    scope?: 'page' | 'container';
}) {
    if (!isLoading) return null;

    return (
        <div
            role="status"
            aria-live="polite"
            className={cn(
                'bg-background/60 inset-0 z-100 flex flex-col items-center justify-center backdrop-blur-md',
                scope === 'container' ? 'absolute rounded-2xl' : 'fixed',
            )}
        >
            <div className="bg-sidebar flex size-20 items-center justify-center rounded-3xl shadow-xl">
                <div className="squircle-spin bg-accent size-9" />
            </div>
            <p className="text-foreground mt-5 text-sm font-semibold">{message}</p>
        </div>
    );
}
