import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

export const metadata: Metadata = { title: 'Pagamento simulado', robots: { index: false } };

/** Destino do link de pagamento do Asaas simulado; só existe em desenvolvimento. */
export default function SimulatedAsaasPage() {
    if (process.env.NODE_ENV !== 'development') notFound();
    return (
        <main className="flex min-h-screen items-center justify-center p-8">
            <div className="bg-card max-w-md space-y-3 rounded-2xl p-8 shadow-sm">
                <h1 className="text-2xl font-bold">Pagamento simulado</h1>
                <p className="text-muted-foreground">
                    Esta é a página de pagamento do Asaas simulado. Para dar o pagamento como feito,
                    use o botão &quot;Simular pagamento&quot; no título.
                </p>
            </div>
        </main>
    );
}
