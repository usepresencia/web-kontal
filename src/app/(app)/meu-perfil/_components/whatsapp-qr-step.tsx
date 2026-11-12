'use client';

import { Button } from '@/lib/_components/ui/button';
import { QrCode } from 'lucide-react';
import Image from 'next/image';
import type { WhatsAppQr } from '../_utils/whatsapp-transport';

/** Etapa do pareamento por QR Code: mostra o código, a situação da consulta e as ações. */
export function WhatsAppQrStep({
    qr,
    isPreview,
    expired,
    pollError,
    pending,
    onRegenerate,
    onConfirm,
    onBack,
}: {
    qr: Extract<WhatsAppQr, { qrCodeBase64: string }>;
    isPreview: boolean;
    expired: boolean;
    pollError: string | null;
    pending: boolean;
    onRegenerate: () => void;
    onConfirm?: () => void;
    onBack: () => void;
}) {
    return (
        <div className="mx-auto flex max-w-md flex-col items-center gap-5 py-5 text-center">
            <h3 className="font-display text-lg font-semibold">Escaneie o QR Code</h3>
            <p className="text-muted-foreground text-sm">
                {isPreview
                    ? 'Simulação local. Nenhum aparelho será vinculado.'
                    : 'No WhatsApp, abra Aparelhos conectados e escolha Conectar aparelho.'}
            </p>
            {isPreview ? (
                <QrCode
                    className="text-primary size-64 max-w-full p-3"
                    aria-label="QR Code ilustrativo de desenvolvimento"
                />
            ) : (
                <Image
                    unoptimized
                    width={256}
                    height={256}
                    src={qr.qrCodeBase64}
                    alt="QR Code para conectar o WhatsApp da empresa"
                    className={`bg-card size-64 max-w-full rounded-2xl p-3 ${expired ? 'opacity-20' : ''}`}
                />
            )}
            <p className="text-muted-foreground text-xs" role="status">
                {pollError
                    ? 'A consulta foi interrompida. Tente gerar o QR Code novamente.'
                    : expired
                      ? 'O QR Code expirou. Gere um novo para continuar.'
                      : 'Aguardando confirmação no celular…'}
            </p>
            <Button
                type="button"
                variant="save"
                size="action"
                disabled={pending}
                onClick={onRegenerate}
            >
                Gerar novo QR Code
            </Button>
            {onConfirm && (
                <Button
                    type="button"
                    variant="save"
                    size="action"
                    disabled={pending}
                    onClick={onConfirm}
                >
                    Confirmar pareamento (dev)
                </Button>
            )}
            <Button type="button" variant="cancel" onClick={onBack}>
                Voltar
            </Button>
        </div>
    );
}
