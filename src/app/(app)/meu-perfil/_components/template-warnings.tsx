import { TriangleAlert } from 'lucide-react';

/** Avisos sobre campos que o template escolhido pede e que podem faltar neste uso. */
export function TemplateWarnings({ warnings }: { warnings?: string[] }) {
    if (!warnings?.length) return null;
    return (
        <div role="note" className="text-warning flex gap-2 rounded-xl px-3 py-2 text-xs">
            <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <ul className="space-y-1">
                {warnings.map(warning => (
                    <li key={warning}>{warning}</li>
                ))}
            </ul>
        </div>
    );
}
