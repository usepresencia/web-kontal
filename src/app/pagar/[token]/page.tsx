import { resolvePayLinkAction } from '@/actions/pay-link';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PayMethodPicker } from './_components/pay-method-picker';

export const metadata: Metadata = { title: 'Pagamento', robots: { index: false } };

const MESSAGES = {
    PAID: 'Este pagamento já foi recebido. Obrigado!',
    CANCELLED: 'Esta cobrança foi cancelada. Fale com quem enviou o link.',
    UNAVAILABLE: 'Este link de pagamento é inválido ou não está mais disponível.',
} as const;

const isWebAddress = (value: string) => /^https?:\/\//i.test(value);

export default async function PayPage({ params }: { params: Promise<{ token: string }> }) {
    const { token } = await params;
    const link = await resolvePayLinkAction(token);
    if (link.state === 'READY' && link.url && isWebAddress(link.url)) redirect(link.url);
    return (
        <main className="flex min-h-screen items-center justify-center p-8">
            <div className="bg-card w-full max-w-md space-y-4 rounded-2xl p-8 shadow-sm">
                <h1 className="text-2xl font-bold">Pagamento</h1>
                {link.state === 'CHOOSE' && link.methods?.length ? (
                    <PayMethodPicker
                        token={token}
                        companyName={link.companyName}
                        description={link.description}
                        amount={link.amount}
                        dueDate={link.dueDate}
                        methods={link.methods}
                    />
                ) : (
                    <p className="text-muted-foreground">
                        {link.state === 'PAID' || link.state === 'CANCELLED'
                            ? MESSAGES[link.state]
                            : MESSAGES.UNAVAILABLE}
                    </p>
                )}
            </div>
        </main>
    );
}
