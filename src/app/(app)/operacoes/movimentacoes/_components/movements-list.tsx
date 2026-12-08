import { EmptyState } from '@/lib/_components/empty-state';
import type { BankMovement } from '@/lib/api/schemas/bank-movement';
import { MovementCard } from './movement-card';

/** Lista das movimentações pendentes; vazia, explica que o Kontal concilia sozinho. */
export function MovementsList({ movements }: { movements: BankMovement[] }) {
    if (movements.length === 0)
        return (
            <EmptyState
                title="Nenhuma movimentação pendente"
                description="O Kontal concilia o que consegue sozinho; aqui aparece só o que precisa da sua decisão."
            />
        );
    return (
        <ul className="space-y-3">
            {movements.map(movement => (
                <MovementCard key={movement.id} movement={movement} />
            ))}
        </ul>
    );
}
