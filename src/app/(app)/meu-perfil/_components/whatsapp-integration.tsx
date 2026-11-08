'use client';

import { FILTER_PILL_CLASS } from '@/lib/_components/filter-field';
import { PillSelect } from '@/lib/_components/pill-fields';
import { Button } from '@/lib/_components/ui/button';
import { LoadingOverlay } from '@/lib/_components/ui/loading-overlay';
import { cn } from '@/lib/_utils/cn';
import { notify } from '@/lib/_utils/notify';
import { ArrowRight, Check, QrCode, ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { WhatsAppConnectedPreview } from './whatsapp-connected-preview';
import { WhatsAppIcon } from './whatsapp-icon';
import { WhatsAppMethodChoice, type WhatsAppMethod } from './whatsapp-method-choice';

export function WhatsAppIntegration({
    previewConnected = false,
    previewMode = 'official',
}: {
    previewConnected?: boolean;
    previewMode?: 'official' | 'qr';
}) {
    const [step, setStep] = useState<'empty' | 'method' | 'connect'>('empty');
    const [method, setMethod] = useState<WhatsAppMethod | null>(null);
    const [identificationResult, setIdentificationResult] = useState('success');
    const [identifying, startIdentification] = useTransition();
    const router = useRouter();
    const identificationRef = useRef<AbortController | null>(null);
    useEffect(() => {
        const abort = () => identificationRef.current?.abort();
        const onNavigation = (event: MouseEvent) => {
            if (
                event.button !== 0 ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
            )
                return;
            const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
            if (link && link.getAttribute('target') !== '_blank') abort();
        };
        // Cancela antes de iniciar outra navegação, sem esperar o desmontar da transição.
        document.addEventListener('click', onNavigation, true);
        window.addEventListener('popstate', abort);
        return () => {
            abort();
            document.removeEventListener('click', onNavigation, true);
            window.removeEventListener('popstate', abort);
        };
    }, []);

    const connect = () => {
        if (!method || identifying) return;
        if (process.env.NODE_ENV !== 'development') {
            setStep('connect');
            return;
        }
        const controller = new AbortController();
        identificationRef.current = controller;
        startIdentification(async () => {
            try {
                // Apenas a simulação em dev aguarda este intervalo; nenhuma API real é chamada.
                await new Promise(resolve => setTimeout(resolve, 700));
                if (controller.signal.aborted) return;
                if (identificationResult === 'error')
                    throw new Error('Falha simulada de identificação');
                const params = new URLSearchParams(window.location.search);
                params.set('secao', 'whatsapp');
                params.set('preview', 'conectado');
                params.set('tipo', method === 'coex' ? 'qr' : 'official');
                router.replace(`/meu-perfil?${params.toString()}`, { scroll: false });
            } catch {
                if (controller.signal.aborted) return;
                notify(
                    'error',
                    'Não foi possível identificar a conexão. Tente novamente.',
                    'Falha na conexão',
                );
            }
        });
    };
    const reset = () => {
        setStep('empty');
        setMethod(null);
    };

    if (process.env.NODE_ENV === 'development' && previewConnected)
        return <WhatsAppConnectedPreview initialMode={previewMode} />;

    if (step === 'empty') {
        return (
            <div className="flex min-h-96 flex-col items-center justify-center gap-4 px-0 py-8 text-center sm:px-6">
                <div className="relative mb-2">
                    <span
                        className="bg-positive/10 pointer-events-none absolute -inset-2 rounded-3xl blur-xl"
                        aria-hidden="true"
                    />
                    <div className="bg-positive/10 relative flex size-20 items-center justify-center rounded-2xl shadow-sm">
                        <WhatsAppIcon className="text-positive size-10" />
                    </div>
                </div>
                <h3 className="font-display text-foreground max-w-md text-xl font-semibold text-balance">
                    Seu assessor contábil no WhatsApp.
                </h3>
                <p className="text-muted-foreground max-w-md text-sm">
                    Identifique de quem é cada pagamento, reúna comprovantes e esclareça as
                    pendências dos seus lançamentos.
                </p>
                <Button
                    type="button"
                    variant="save"
                    size="action"
                    onClick={() => setStep('method')}
                    className="mt-2 h-auto min-h-12 max-w-full gap-2 py-3 whitespace-normal"
                >
                    Conectar WhatsApp
                    <ArrowRight className="text-accent size-4" aria-hidden="true" />
                </Button>
                <div className="text-muted-foreground mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs">
                    {[
                        'Contexto dos lançamentos',
                        'Comprovantes reunidos',
                        'Pendências acompanhadas',
                    ].map(label => (
                        <span key={label} className="flex items-center gap-1.5">
                            <Check className="text-positive size-3.5" aria-hidden="true" />
                            {label}
                        </span>
                    ))}
                </div>
                <p className="text-muted-foreground text-xs">
                    A conexão com o WhatsApp estará disponível em breve.
                </p>
            </div>
        );
    }

    const qr = method === 'coex';
    return (
        <>
            <LoadingOverlay
                isLoading={identifying}
                message="Identificando conexão…"
                scope="container"
            />
            <div
                className="mx-auto w-full max-w-3xl py-4 sm:py-6"
                aria-busy={identifying}
                inert={identifying || undefined}
            >
                <h3 className="font-display text-foreground text-lg font-semibold">
                    {step === 'method'
                        ? 'Como deseja conectar?'
                        : qr
                          ? 'Escaneie o QR Code'
                          : 'Conectar com a API oficial da Meta'}
                </h3>
                <p className="text-muted-foreground mt-1 text-sm">
                    {step === 'method'
                        ? 'Escolha como seu assessor contábil vai se comunicar pelo WhatsApp.'
                        : qr
                          ? 'Use o WhatsApp no celular que vai ficar conectado.'
                          : 'Mantenha seu WhatsApp Business ou escolha um número novo no fluxo da Meta.'}
                </p>
                <div
                    className="from-primary/30 mt-4 h-px w-3/5 bg-linear-to-r to-transparent"
                    aria-hidden="true"
                />
                <div className="mt-6">
                    {step === 'method' ? (
                        <>
                            {process.env.NODE_ENV === 'development' && (
                                <div className="bg-background/60 mb-5 max-w-xs rounded-xl p-3">
                                    <PillSelect
                                        name="identification-result"
                                        label="Resultado da identificação (dev)"
                                        value={identificationResult}
                                        onChange={setIdentificationResult}
                                        options={[
                                            { value: 'success', label: 'Sucesso' },
                                            { value: 'error', label: 'Erro' },
                                        ]}
                                        className={FILTER_PILL_CLASS}
                                    />
                                </div>
                            )}
                            <WhatsAppMethodChoice
                                selected={method}
                                onSelect={setMethod}
                                onConnect={connect}
                                onBack={reset}
                                identifying={identifying}
                            />
                        </>
                    ) : (
                        <>
                            <div className="flex flex-col items-center gap-6 text-center">
                                <div
                                    className={cn(
                                        'bg-background/40 flex max-w-full flex-col items-center justify-center gap-4 rounded-2xl p-5',
                                        qr ? 'min-h-64 w-64' : 'min-h-64 w-full',
                                    )}
                                >
                                    {qr ? (
                                        <QrCode
                                            className="text-muted-foreground size-12"
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <ShieldCheck
                                            className="text-positive size-12"
                                            aria-hidden="true"
                                        />
                                    )}
                                    <p
                                        id="whatsapp-unavailable"
                                        className="text-muted-foreground max-w-md text-sm"
                                    >
                                        {qr
                                            ? 'O QR Code será exibido aqui quando a integração estiver disponível.'
                                            : 'A conexão com a Meta ainda não está disponível no Kontal.'}
                                    </p>
                                    <Button
                                        type="button"
                                        disabled
                                        aria-describedby="whatsapp-unavailable"
                                        className="h-auto min-h-10 whitespace-normal"
                                    >
                                        {qr ? 'Gerar QR Code' : 'Abrir fluxo da Meta'}
                                    </Button>
                                </div>
                                {qr && (
                                    <div className="w-full max-w-sm text-left">
                                        <h4 className="text-foreground text-sm font-semibold">
                                            Como conectar
                                        </h4>
                                        <ol className="text-muted-foreground mt-3 space-y-3 text-sm">
                                            {[
                                                'Abra o WhatsApp no celular que vai ficar conectado.',
                                                'Toque em Configurações → Aparelhos conectados.',
                                                'Toque em Conectar aparelho e aponte a câmera para o código.',
                                            ].map((instruction, index) => (
                                                <li
                                                    key={instruction}
                                                    className="flex items-start gap-2"
                                                >
                                                    <span className="bg-primary/10 text-primary flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold">
                                                        {index + 1}
                                                    </span>
                                                    <span>{instruction}</span>
                                                </li>
                                            ))}
                                        </ol>
                                    </div>
                                )}
                            </div>
                            <div className="mt-6 flex flex-wrap justify-end gap-3">
                                <Button
                                    type="button"
                                    variant="cancel"
                                    size="action"
                                    onClick={reset}
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setStep('method')}
                                >
                                    Voltar
                                </Button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </>
    );
}
