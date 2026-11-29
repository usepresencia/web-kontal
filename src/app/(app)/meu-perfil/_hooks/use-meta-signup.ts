'use client';
import { authorizeMetaAction } from '@/actions/whatsapp';
import type { MetaConnectionInput, WhatsAppOptions } from '@/lib/api/schemas/whatsapp';
import { useEffect, useRef, useState } from 'react';
interface MetaSdk {
    init(options: Record<string, unknown>): void;
    login(
        callback: (response: { authResponse?: { code?: string } }) => void,
        options: Record<string, unknown>,
    ): void;
}
declare global {
    interface Window {
        FB?: MetaSdk;
    }
}
const SDK_ID = 'kontal-meta-sdk';
const META_ORIGINS = new Set([
    'https://www.facebook.com',
    'https://web.facebook.com',
    'https://business.facebook.com',
]);
export function useMetaSignup(
    options: WhatsAppOptions['meta'],
    enabled: boolean,
    onComplete: (input: MetaConnectionInput) => Promise<void>,
    onError: (message: string) => void,
) {
    const [ready, setReady] = useState(false),
        [generation, setGeneration] = useState(0),
        [loading, setLoading] = useState(false),
        [preparing, setPreparing] = useState(false),
        [error, setError] = useState<string | null>(null);
    const session = useRef<{ connectionId: string; state: string } | null>(null);
    const cleanup = useRef<(() => void) | null>(null),
        life = useRef(0),
        preparedAt = useRef(0);
    const completeRef = useRef(onComplete),
        errorRef = useRef(onError);
    useEffect(() => {
        completeRef.current = onComplete;
        errorRef.current = onError;
    }, [onComplete, onError]);
    useEffect(() => {
        const lifecycle = ++life.current;
        setReady(false);
        session.current = null;
        setError(null);
        setLoading(false);
        if (!enabled || !options) {
            setPreparing(false);
            return;
        }
        let active = true,
            finished = false;
        setPreparing(true);
        const failSetup = (message: string) => {
            if (!active || finished) return;
            finished = true;
            window.clearTimeout(deadline);
            setPreparing(false);
            setError(message);
            errorRef.current(message);
        };
        const deadline = window.setTimeout(
            () => failSetup('A preparação da conexão Meta expirou. Tente novamente.'),
            12000,
        );
        const initialize = async () => {
            if (!active || finished) return;
            try {
                if (!window.FB) throw new Error('SDK unavailable');
                window.FB.init({
                    appId: options.appId,
                    version: options.version,
                    cookie: false,
                    xfbml: false,
                });
                const result = await authorizeMetaAction();
                if (!active || finished) return;
                if (!result.ok) {
                    failSetup(result.message ?? 'Não foi possível preparar a conexão Meta.');
                    return;
                }
                finished = true;
                window.clearTimeout(deadline);
                session.current = result.data;
                preparedAt.current = Date.now();
                setReady(true);
                setPreparing(false);
            } catch {
                failSetup('Não foi possível preparar a conexão Meta. Tente novamente.');
            }
        };
        const failed = () => {
            document.getElementById(SDK_ID)?.remove();
            failSetup('Não foi possível carregar a conexão com a Meta.');
        };
        const loaded = () => {
            if (!window.FB) {
                failed();
                return;
            }
            void initialize();
        };
        let script = document.getElementById(SDK_ID) as HTMLScriptElement | null;
        if (window.FB) void initialize();
        else {
            const created = !script;
            if (!script) {
                script = document.createElement('script');
                script.id = SDK_ID;
                script.src = 'https://connect.facebook.net/pt_BR/sdk.js';
                script.async = true;
                script.nonce =
                    document.querySelector<HTMLScriptElement>('script[nonce]')?.nonce ?? '';
            }
            script.addEventListener('load', loaded);
            script.addEventListener('error', failed);
            if (created) document.head.appendChild(script);
        }
        return () => {
            active = false;
            life.current = lifecycle + 1;
            window.clearTimeout(deadline);
            script?.removeEventListener('load', loaded);
            script?.removeEventListener('error', failed);
            cleanup.current?.();
        };
    }, [enabled, options, generation]);
    const connect = () => {
        if (!ready || !window.FB || !options || !session.current || loading) return;
        if (Date.now() - preparedAt.current > 9 * 60000) {
            errorRef.current('A autorização expirou. Prepare novamente a conexão.');
            setReady(false);
            setGeneration(value => value + 1);
            return;
        }
        cleanup.current?.();
        setLoading(true);
        const authorization = session.current,
            version = life.current;
        let phoneId: string | undefined,
            wabaId: string | undefined,
            code: string | undefined,
            settled = false,
            sdkFinished = false;
        const finish = async () => {
            if (settled || !code || !phoneId || !wabaId) return;
            settled = true;
            cleanup.current?.();
            session.current = null;
            try {
                await completeRef.current({
                    ...authorization,
                    code,
                    phoneNumberId: phoneId,
                    wabaId,
                });
            } catch {
                if (life.current === version)
                    errorRef.current('Não foi possível concluir a conexão Meta. Tente novamente.');
            } finally {
                if (life.current === version) {
                    setLoading(false);
                    setReady(false);
                    setGeneration(value => value + 1);
                }
            }
        };
        const fail = (message: string) => {
            if (settled) return;
            settled = true;
            cleanup.current?.();
            if (life.current === version) {
                setLoading(false);
                errorRef.current(message);
            }
        };
        const listener = (event: MessageEvent) => {
            if (!META_ORIGINS.has(event.origin)) return;
            let data: unknown = event.data;
            try {
                if (typeof data === 'string') {
                    if (data.length > 65536) return;
                    data = JSON.parse(data);
                }
            } catch {
                return;
            }
            if (!data || typeof data !== 'object') return;
            const payload = data as {
                type?: string;
                event?: string;
                data?: { phone_number_id?: unknown; waba_id?: unknown };
            };
            if (payload.type !== 'WA_EMBEDDED_SIGNUP') return;
            if (
                ['FINISH', 'FINISH_ONLY_WABA', 'FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING'].includes(
                    payload.event ?? '',
                )
            ) {
                if (
                    typeof payload.data?.phone_number_id === 'string' &&
                    /^\d{5,30}$/.test(payload.data.phone_number_id)
                )
                    phoneId = payload.data.phone_number_id;
                if (
                    typeof payload.data?.waba_id === 'string' &&
                    /^\d{5,30}$/.test(payload.data.waba_id)
                )
                    wabaId = payload.data.waba_id;
                void finish();
            } else if (payload.event === 'CANCEL' || payload.event === 'ERROR')
                fail('A conexão com a Meta foi cancelada ou não pôde ser concluída.');
        };
        window.addEventListener('message', listener);
        const timer = window.setTimeout(
            () =>
                fail(
                    sdkFinished
                        ? 'A Meta não informou o número selecionado. Inicie novamente.'
                        : 'A conexão com a Meta expirou.',
                ),
            5 * 60000,
        );
        cleanup.current = () => {
            settled = true;
            window.removeEventListener('message', listener);
            window.clearTimeout(timer);
        };
        try {
            window.FB.login(
                response => {
                    if (settled) return;
                    sdkFinished = true;
                    if (!response.authResponse?.code) {
                        fail('A conexão com a Meta foi cancelada.');
                        return;
                    }
                    code = response.authResponse.code;
                    void finish();
                },
                {
                    config_id: options.configId,
                    response_type: 'code',
                    override_default_response_type: true,
                    extras: { setup: {}, sessionInfoVersion: '3' },
                },
            );
        } catch {
            fail(
                'Não foi possível abrir a conexão Meta. Verifique o bloqueio de pop-ups e tente novamente.',
            );
        }
    };
    return {
        ready,
        loading,
        preparing,
        error,
        connect,
        retry: () => setGeneration(value => value + 1),
    };
}
