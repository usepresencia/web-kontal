import type { Metadata } from 'next';
import { SessionExpiredRedirect } from './session-expired-redirect';

export const metadata: Metadata = { title: 'Sessão expirada', robots: { index: false } };

/** Encerra a sessão com uma navegação completa até a rota que limpa os cookies. */
export default function SessionExpiredPage() {
    return (
        <main className="flex min-h-screen items-center justify-center p-8">
            <SessionExpiredRedirect />
        </main>
    );
}
