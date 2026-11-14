import { describeUnsubscribeAction } from '@/actions/unsubscribe';
import type { Metadata } from 'next';
import { UnsubscribeConfirm } from './_components/unsubscribe-confirm';

export const metadata: Metadata = { title: 'Descadastro de avisos', robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function UnsubscribePage({ searchParams }: Props) {
    const raw = (await searchParams).token;
    const token = typeof raw === 'string' ? raw : '';
    const result = await describeUnsubscribeAction(token);
    return (
        <main className="flex min-h-screen items-center justify-center p-8">
            <div className="bg-card max-w-md space-y-4 rounded-2xl p-8 shadow-sm">
                <h1 className="text-2xl font-bold">Avisos por e-mail</h1>
                {result.ok ? (
                    <UnsubscribeConfirm token={token} partyName={result.partyName} />
                ) : (
                    <p className="text-muted-foreground">
                        Este link de descadastro é inválido ou expirou.
                    </p>
                )}
            </div>
        </main>
    );
}
