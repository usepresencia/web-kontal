import { Badge } from '@/lib/_components/ui/badge';
import { cn } from '@/lib/_utils/cn';
import { formatAmount } from '@/lib/_utils/money';
import { formatDate } from '@/lib/_utils/title-labels';
import type { BankMovement } from '@/lib/api/schemas/bank-movement';
import { ArrowDownCircle, ArrowUpCircle } from 'lucide-react';
import { providerLabel } from '../_utils/provider-labels';
import { reasonLabel } from '../_utils/reason-labels';
import { MovementActions } from './movement-actions';

/** Movimentação pendente: valor, data, pagador ou favorecido, descrição e o motivo da pendência. */
export function MovementCard({ movement }: { movement: BankMovement }) {
    const incoming = movement.direction === 'IN';
    const role = incoming ? 'Pagador' : 'Favorecido';
    const Icon = incoming ? ArrowDownCircle : ArrowUpCircle;
    const reason = reasonLabel(movement.pendingReason, movement.direction);
    return (
        <li className="bg-card space-y-3 rounded-2xl p-5 shadow-sm">
            <div className="flex items-start gap-3">
                <div
                    className={cn(
                        'flex size-9 shrink-0 items-center justify-center rounded-full',
                        incoming ? 'bg-positive/10 text-positive' : 'bg-negative/10 text-negative',
                    )}
                >
                    <Icon className="size-5" aria-hidden />
                </div>
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <p className="truncate font-semibold">
                            {role}: {movement.counterparty.name ?? `${role} não identificado`}
                        </p>
                        {movement.provider && (
                            <Badge variant="outline" className="shrink-0">
                                {providerLabel(movement.provider)}
                            </Badge>
                        )}
                    </div>
                    <p className="text-muted-foreground text-sm">
                        {formatDate(movement.occurredAt.slice(0, 10))}
                        {movement.counterparty.document && ` · ${movement.counterparty.document}`}
                    </p>
                    {movement.description && (
                        <p className="text-muted-foreground truncate text-sm">
                            {movement.description}
                        </p>
                    )}
                </div>
                <p
                    className={cn(
                        'shrink-0 font-semibold',
                        incoming ? 'text-positive' : 'text-negative',
                    )}
                >
                    {formatAmount(movement.amount)}
                </p>
            </div>
            {reason && (
                <p className="bg-muted text-foreground rounded-xl px-3 py-2 text-sm">{reason}</p>
            )}
            <MovementActions movement={movement} />
        </li>
    );
}
