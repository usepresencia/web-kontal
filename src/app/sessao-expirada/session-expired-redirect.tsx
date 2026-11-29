'use client';

import { LOGIN_PATH } from '@/lib/auth/paths';
import { useEffect } from 'react';

/** Navegação completa até a rota que reinicia o login. */
export function SessionExpiredRedirect() {
    useEffect(() => {
        window.location.replace(LOGIN_PATH);
    }, []);
    return (
        <p className="text-muted-foreground text-sm">
            Sua sessão expirou. Redirecionando… Se nada acontecer,{' '}
            <a className="text-foreground underline" href={LOGIN_PATH}>
                entre de novo
            </a>
            .
        </p>
    );
}
