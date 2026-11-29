'use client';

import type { WhatsAppConnection } from '@/lib/api/schemas/whatsapp';
import { useEffect, useState, type RefObject } from 'react';
import type { WhatsAppQr, WhatsAppTransport } from '../_utils/whatsapp-transport';

const QR_LIFETIME_MS = 45_000;
const POLL_INTERVAL_MS = 3000;
const POLL_FAILED = 'Não foi possível consultar a conexão. Tente novamente.';

type ShownQr = Extract<WhatsAppQr, { qrCodeBase64: string }> | null;

/** Informa se o QR Code mostrado já passou do prazo de validade. */
export function useQrExpiration(qr: ShownQr): boolean {
    const [expired, setExpired] = useState(false);
    useEffect(() => {
        if (!qr) return;
        setExpired(false);
        const timeout = window.setTimeout(() => setExpired(true), QR_LIFETIME_MS);
        return () => window.clearTimeout(timeout);
    }, [qr]);
    return expired;
}

/**
 * Consulta a conexão enquanto o QR Code está na tela e avisa quando ela conecta ou a consulta falha.
 * Respostas de uma tentativa anterior (outra `epoch`) são descartadas.
 */
export function useQrPolling({
    qr,
    api,
    epoch,
    onConnected,
    onError,
}: {
    qr: ShownQr;
    api: Pick<WhatsAppTransport, 'refresh'>;
    epoch: RefObject<number>;
    onConnected: (connection: WhatsAppConnection) => void;
    onError: (message: string) => void;
}) {
    useEffect(() => {
        if (!qr) return;
        let stopped = false;
        let busy = false;
        const currentEpoch = epoch.current;
        const stale = () => stopped || currentEpoch !== epoch.current;
        const timer = window.setInterval(async () => {
            if (busy || currentEpoch !== epoch.current) return;
            busy = true;
            try {
                const result = await api.refresh(qr.connectionId);
                if (stale()) return;
                if (!result.ok) {
                    window.clearInterval(timer);
                    onError(result.message ?? POLL_FAILED);
                } else if (result.data.status === 'CONNECTED') {
                    onConnected(result.data);
                }
            } catch {
                if (!stale()) {
                    window.clearInterval(timer);
                    onError(POLL_FAILED);
                }
            } finally {
                busy = false;
            }
        }, POLL_INTERVAL_MS);
        return () => {
            stopped = true;
            window.clearInterval(timer);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [qr, api]);
}
