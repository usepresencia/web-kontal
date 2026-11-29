'use client';

import { startEmailSessionAction } from '@/actions/email-access';
import { LoadingOverlay } from '@/lib/_components/ui/loading-overlay';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

export function EmailAccess() {
    const started = useRef(false);
    const [error, setError] = useState<string | null>(null);
    useEffect(() => {
        if (started.current) return;
        started.current = true;
        const token = new URLSearchParams(window.location.hash.slice(1)).get('token') ?? '';
        window.history.replaceState(null, '', window.location.pathname);
        void startEmailSessionAction(token)
            .then(result => {
                if (result.ok) window.location.replace(result.path);
                else setError(result.message);
            })
            .catch(() => setError('Não foi possível entrar agora. Acesse pelo login do Kontal.'));
    }, []);

    if (!error) return <LoadingOverlay isLoading message="Entrando na sua conta…" />;

    return (
        <main className="flex min-h-screen items-center justify-center p-8">
            <section className="bg-card max-w-md space-y-4 rounded-2xl p-8 shadow-sm">
                <h1 className="text-2xl font-bold">Acessar o Kontal</h1>
                <p role="alert" className="text-muted-foreground">
                    {error}
                </p>
                <Link href="/home" className="text-primary underline">
                    Entrar pelo login
                </Link>
            </section>
        </main>
    );
}
