import { loadBankMovementsAction } from '@/actions/bank-movements';
import { MovementsList } from './_components/movements-list';

export default async function BankMovementsPage() {
    const movements = await loadBankMovementsAction();
    return (
        <div className="space-y-6">
            <header>
                <h1 className="text-2xl font-bold">Movimentações do banco</h1>
                <p className="text-muted-foreground text-sm">
                    Só aparece o que o Kontal não conseguiu conciliar sozinho e precisa da sua
                    decisão
                </p>
            </header>
            <MovementsList movements={movements} />
        </div>
    );
}
