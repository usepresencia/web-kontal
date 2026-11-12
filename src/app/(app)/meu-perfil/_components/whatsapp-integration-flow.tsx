'use client';
import {
    connectMetaAction,
    disconnectWhatsAppAction,
    loadWhatsAppConnectionsAction,
    refreshWhatsAppAction,
    regenerateWhatsAppQrAction,
    startEvolutionAction,
} from '@/actions/whatsapp';
import { Button } from '@/lib/_components/ui/button';
import { LoadingOverlay } from '@/lib/_components/ui/loading-overlay';
import { notify } from '@/lib/_utils/notify';
import type { WhatsAppConnection, WhatsAppOptions } from '@/lib/api/schemas/whatsapp';
import { ArrowRight } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState, useTransition } from 'react';
import { useMetaSignup } from '../_hooks/use-meta-signup';
import { useQrExpiration, useQrPolling } from '../_hooks/use-qr-pairing';
import { LIVE_CONVERSATION_TRANSPORT } from '../_utils/whatsapp-conversation-transport';
import { isWhatsAppDevMode } from '../_utils/whatsapp-preview';
import type { WhatsAppQr, WhatsAppTransport } from '../_utils/whatsapp-transport';
import { WhatsAppConnectionDetails } from './whatsapp-connection-details';
import { WhatsAppConnectionTabs } from './whatsapp-connection-tabs';
import { WhatsAppMethodChoice, type WhatsAppMethod } from './whatsapp-method-choice';
import { WhatsAppQrStep } from './whatsapp-qr-step';
const AccountingPendingPreview = lazy(() =>
    import('./accounting-pending-preview').then(module => ({
        default: module.AccountingPendingPreview,
    })),
);
const LIVE_TRANSPORT: WhatsAppTransport = {
    conversation: LIVE_CONVERSATION_TRANSPORT,
    list: loadWhatsAppConnectionsAction,
    start: startEvolutionAction,
    qr: regenerateWhatsAppQrAction,
    refresh: refreshWhatsAppAction,
    disconnect: disconnectWhatsAppAction,
};
export function WhatsAppIntegrationFlow({
    connections = [],
    options = { evolutionAvailable: false, meta: null },
    canManage = false,
    transport,
}: {
    connections?: WhatsAppConnection[];
    options?: WhatsAppOptions;
    canManage?: boolean;
    transport?: WhatsAppTransport;
}) {
    const isPreview = isWhatsAppDevMode() && !!transport;
    const api = isPreview ? transport! : LIVE_TRANSPORT;
    const [connection, setConnection] = useState<WhatsAppConnection | null>(connections[0] ?? null);
    const [choosing, setChoosing] = useState(false);
    const [method, setMethod] = useState<WhatsAppMethod | null>(null);
    const [qr, setQr] = useState<{ connectionId: string; qrCodeBase64: string } | null>(null);
    const [pending, startTransition] = useTransition();
    const alive = useRef(true);
    const epoch = useRef(0);
    const operationInProgress = useRef(false);
    const [disconnecting, setDisconnecting] = useState(false);
    const [pollError, setPollError] = useState<string | null>(null);
    useEffect(() => {
        alive.current = true;
        return () => {
            alive.current = false;
        };
    }, []);
    const fail = (message: string) => notify('error', message);
    const syncConnection = async () => {
        const result = await api.list().catch(() => null);
        if (alive.current && result?.ok) setConnection(result.data[0] ?? null);
    };
    const signup = useMetaSignup(
        options.meta,
        !isPreview && canManage && choosing && method === 'embedded_signup',
        async input => {
            try {
                const result = await connectMetaAction(input);
                if (!alive.current) return;
                if (result.ok) {
                    setConnection(result.data);
                    setChoosing(false);
                    if (result.data.status === 'CONNECTED')
                        notify('success', 'WhatsApp conectado.');
                    else fail('A Meta não confirmou a ativação. Confira os detalhes da conexão.');
                } else {
                    fail(result.message ?? 'Não foi possível conectar com a Meta.');
                    await syncConnection();
                }
            } catch {
                if (alive.current) {
                    fail('Não foi possível conectar com a Meta. Tente novamente.');
                    await syncConnection();
                }
            }
        },
        fail,
    );
    const expired = useQrExpiration(qr);
    useQrPolling({
        qr,
        api,
        epoch,
        onConnected: data => {
            setConnection(data);
            setQr(null);
            setChoosing(false);
            notify('success', 'WhatsApp conectado.');
        },
        onError: message => {
            setPollError(message);
            fail(message);
        },
    });
    const connected = (data: WhatsAppConnection) => {
        epoch.current++;
        setConnection(data);
        setQr(null);
        setChoosing(false);
        setPollError(null);
        notify('success', isPreview ? 'Simulação de WhatsApp conectada.' : 'WhatsApp conectado.');
    };
    const execute = <T,>(
        run: () => Promise<{ ok: true; data: T } | { ok: false; message?: string }>,
        message: string,
        success: (data: T) => void | Promise<void>,
        syncOnError = false,
    ) => {
        if (operationInProgress.current || !canManage) return;
        operationInProgress.current = true;
        epoch.current++;
        startTransition(async () => {
            try {
                const result = await run();
                if (!alive.current) return;
                if (result.ok) await success(result.data);
                else {
                    fail(result.message ?? message);
                    if (syncOnError) await syncConnection();
                }
            } catch {
                if (alive.current) {
                    fail(message);
                    if (syncOnError) await syncConnection();
                }
            } finally {
                operationInProgress.current = false;
            }
        });
    };
    const applyQr = async (data: WhatsAppQr) => {
        if (data.qrCodeBase64 === null) {
            connected(data.connection);
            return;
        }
        setQr(data);
        setPollError(null);
        await syncConnection();
    };
    const refresh = () => {
        if (!connection) return;
        execute(
            () => api.refresh(connection.id),
            'Não foi possível atualizar a conexão.',
            data => {
                setConnection(data);
                if (data.status !== 'CONNECTED')
                    fail('A conexão não foi confirmada. Tente reconectar.');
            },
        );
    };
    const disconnect = async () => {
        if (!connection || !canManage) return;
        epoch.current++;
        setDisconnecting(true);
        let message = 'Não foi possível desconectar. Tente novamente.';
        try {
            const result = await api.disconnect(connection.id);
            if (!result.ok) {
                message = result.message ?? message;
                throw new Error('Disconnect failed');
            }
            if (!alive.current) return;
            setConnection(null);
            setQr(null);
            setChoosing(false);
            setPollError(null);
            notify('success', isPreview ? 'Simulação desconectada.' : 'WhatsApp desconectado.');
        } catch {
            if (alive.current) fail(message);
            throw new Error(message);
        } finally {
            if (alive.current) setDisconnecting(false);
        }
    };
    const providerConflict =
        !!connection &&
        ((method === 'embedded_signup' && connection.provider !== 'META') ||
            (method === 'coex' && connection.provider !== 'EVOLUTION'));
    const connect = () => {
        if (!canManage || !method) return;
        if (providerConflict) {
            fail('Desconecte a conexão atual antes de escolher outro provedor.');
            return;
        }
        if (method === 'embedded_signup') {
            if (isPreview && api.connectMeta)
                execute(api.connectMeta, 'Não foi possível simular a conexão Meta.', connected);
            else signup.connect();
            return;
        }
        execute(
            () => (connection?.provider === 'EVOLUTION' ? api.qr(connection.id) : api.start()),
            'Não foi possível gerar o QR Code.',
            applyQr,
            true,
        );
    };
    const connectionStatus = connection && (
        <div className="space-y-5">
            <WhatsAppConnectionDetails
                connection={connection}
                canManage={canManage}
                pending={pending || disconnecting}
                onRefresh={refresh}
                onDisconnect={disconnect}
                isPreview={isPreview}
            />
            {isPreview && api.conversation && (
                <Suspense fallback={null}>
                    <AccountingPendingPreview
                        connections={async () => {
                            const response = await api.list();
                            return response.ok ? response.data : [];
                        }}
                        transport={api.conversation}
                    />
                </Suspense>
            )}
        </div>
    );
    return (
        <div className="relative isolate min-h-56">
            <LoadingOverlay
                isLoading={pending || signup.loading || signup.preparing || disconnecting}
                scope="container"
                message="Identificando conexão…"
            />
            {connection && !choosing && !qr ? (
                connection.status === 'CONNECTED' && canManage ? (
                    <WhatsAppConnectionTabs
                        connection={connection}
                        status={connectionStatus}
                        templatesTransport={isPreview ? api.templates : undefined}
                    />
                ) : (
                    connectionStatus
                )
            ) : qr ? (
                <WhatsAppQrStep
                    qr={qr}
                    isPreview={isPreview}
                    expired={expired}
                    pollError={pollError}
                    pending={pending}
                    onRegenerate={() =>
                        execute(
                            () => api.qr(qr.connectionId),
                            'Não foi possível atualizar o QR Code.',
                            applyQr,
                            true,
                        )
                    }
                    onConfirm={
                        isPreview && api.confirmQr
                            ? () =>
                                  execute(
                                      api.confirmQr!,
                                      'Não foi possível confirmar a simulação.',
                                      connected,
                                  )
                            : undefined
                    }
                    onBack={() => {
                        epoch.current++;
                        setQr(null);
                        setChoosing(false);
                        execute(api.list, 'Não foi possível consultar a conexão.', rows =>
                            setConnection(rows[0] ?? null),
                        );
                    }}
                />
            ) : choosing ? (
                <div className="mx-auto max-w-3xl space-y-5 py-4">
                    <div>
                        <h3 className="font-display text-lg font-semibold">
                            Como deseja conectar?
                        </h3>
                        <p className="text-muted-foreground mt-1 text-sm">
                            Escolha a conexão usada para os convites e notificações da empresa.
                        </p>
                    </div>
                    <WhatsAppMethodChoice
                        selected={method}
                        onSelect={setMethod}
                        onConnect={connect}
                        onBack={() => setChoosing(false)}
                        identifying={pending || signup.loading}
                        connectDisabled={
                            !canManage ||
                            providerConflict ||
                            (!isPreview &&
                                (method === 'embedded_signup'
                                    ? !signup.ready
                                    : !options.evolutionAvailable))
                        }
                    />
                    {providerConflict && (
                        <p className="text-muted-foreground text-sm">
                            Volte aos detalhes e desconecte o número atual antes de escolher outro
                            provedor.
                        </p>
                    )}
                    {!isPreview && method === 'embedded_signup' && signup.error && (
                        <Button
                            type="button"
                            variant="cancel"
                            disabled={signup.preparing}
                            onClick={signup.retry}
                        >
                            Tentar conexão Meta novamente
                        </Button>
                    )}
                    {!isPreview && !options.meta && method === 'embedded_signup' && (
                        <p className="text-muted-foreground text-sm">
                            A API WhatsApp Business ainda precisa ser configurada para o Kontal.
                        </p>
                    )}
                    {!isPreview && !options.evolutionAvailable && method === 'coex' && (
                        <p className="text-muted-foreground text-sm">
                            A API WhatsApp Presencia ainda precisa ser configurada no servidor.
                        </p>
                    )}
                </div>
            ) : (
                <div className="mx-auto flex max-w-xl flex-col items-center gap-4 py-10 text-center">
                    <h3 className="font-display text-xl font-semibold">
                        Conecte o WhatsApp da empresa
                    </h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                        Use seu número para enviar convites e as notificações autorizadas pelos
                        usuários.
                    </p>
                    {canManage ? (
                        <Button
                            type="button"
                            variant="save"
                            size="action"
                            onClick={() => setChoosing(true)}
                        >
                            Conectar WhatsApp
                            <ArrowRight className="text-accent size-4" aria-hidden="true" />
                        </Button>
                    ) : (
                        <p className="text-muted-foreground text-sm">
                            Somente o proprietário pode gerenciar a conexão.
                        </p>
                    )}
                </div>
            )}
            {connection &&
                connection.provider === 'EVOLUTION' &&
                connection.status !== 'CONNECTED' &&
                !choosing &&
                !qr &&
                canManage && (
                    <div className="mt-4 flex justify-end">
                        <Button
                            type="button"
                            variant="save"
                            size="action"
                            onClick={() => {
                                setMethod('coex');
                                setChoosing(true);
                            }}
                        >
                            Reconectar via QR Code
                        </Button>
                    </div>
                )}
        </div>
    );
}
