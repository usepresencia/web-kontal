'use client';

import { useEffect } from 'react';

/** Troca a página pela rota que limpa a sessão e devolve ao Presencia. */
export function SessionExpiredRedirect() {
    useEffect(() => {
        window.location.replace('/api/session/expired');
    }, []);
    return (
        <p className="text-muted-foreground text-sm">
            Sua sessão expirou. Redirecionando… Se nada acontecer,{' '}
            <a className="text-foreground underline" href="/api/session/expired">
                entre de novo
            </a>
            .
        </p>
    );
}
