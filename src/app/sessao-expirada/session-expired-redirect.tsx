'use client';

import { useEffect } from 'react';

/** Navegação completa até a rota que reinicia o login. */
export function SessionExpiredRedirect({ href }: { href: string }) {
    useEffect(() => {
        window.location.replace(href);
    }, [href]);
    return (
        <p className="text-muted-foreground text-sm">
            Sua sessão expirou. Redirecionando… Se nada acontecer,{' '}
            <a className="text-foreground underline" href={href}>
                entre de novo
            </a>
            .
        </p>
    );
}
