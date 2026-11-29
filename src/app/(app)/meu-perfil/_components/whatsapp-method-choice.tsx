'use client';

import { Button } from '@/lib/_components/ui/button';
import { cn } from '@/lib/_utils/cn';
import {
    ArrowRight,
    Check,
    FileText,
    MessageCircle,
    QrCode,
    ReceiptText,
    ShieldCheck,
    Smartphone,
} from 'lucide-react';

export type WhatsAppMethod = 'embedded_signup' | 'coex';

const OPTIONS = [
    {
        key: 'embedded_signup',
        icon: Smartphone,
        badgeIcon: MessageCircle,
        title: 'API WhatsApp Business',
        description:
            'Conecte o número usado para trocar informações contábeis. Você pode manter o WhatsApp Business no celular ou registrar um número dedicado ao Kontal.',
        badge: 'Recomendado',
        official: true,
        features: [
            { icon: ReceiptText, text: 'Identificação e contexto dos lançamentos' },
            { icon: FileText, text: 'Solicitação de comprovantes e informações' },
        ],
    },
    {
        key: 'coex',
        icon: QrCode,
        badgeIcon: QrCode,
        title: 'API WhatsApp Presencia',
        description:
            'Escaneie um QR Code para conectar seu WhatsApp Business, sem precisar de aprovação da Meta. Configuração mais rápida, mas não é a API oficial.',
        badge: 'Via aplicativo',
        official: false,
        features: [
            { icon: QrCode, text: 'Vínculo pelo WhatsApp do celular' },
            { icon: FileText, text: 'Solicitação de comprovantes e informações' },
            { icon: ReceiptText, text: 'Identificação e contexto dos lançamentos' },
        ],
    },
] as const;

export function WhatsAppMethodChoice({
    selected,
    onSelect,
    onConnect,
    onBack,
    identifying = false,
    connectDisabled = false,
}: {
    selected: WhatsAppMethod | null;
    onSelect: (method: WhatsAppMethod) => void;
    onConnect: () => void;
    onBack: () => void;
    identifying?: boolean;
    connectDisabled?: boolean;
}) {
    return (
        <div className="space-y-6">
            <div
                className="grid gap-4 xl:grid-cols-2"
                role="group"
                aria-label="Tipo de conexão WhatsApp"
            >
                {OPTIONS.map(option => {
                    const active = selected === option.key;
                    return (
                        <button
                            key={option.key}
                            type="button"
                            aria-pressed={active}
                            disabled={identifying}
                            onClick={() => onSelect(option.key)}
                            className={cn(
                                'group focus-visible:ring-ring relative flex min-w-0 flex-col overflow-hidden rounded-2xl border p-5 text-left transition-all duration-200 focus-visible:ring-2 focus-visible:outline-none',
                                active
                                    ? 'border-primary bg-primary/5 shadow-sm'
                                    : 'border-border/60 bg-card hover:border-primary/30 hover:bg-primary/5 hover:shadow-sm',
                            )}
                        >
                            {active && (
                                <span
                                    className="bg-accent/10 pointer-events-none absolute -top-16 -right-16 size-40 rounded-full blur-3xl"
                                    aria-hidden="true"
                                />
                            )}
                            <span className="relative mb-4 flex w-full flex-wrap items-start justify-between gap-3">
                                <span className="relative">
                                    <span className="bg-positive/10 text-positive flex size-12 items-center justify-center rounded-2xl">
                                        <option.icon className="size-5" aria-hidden="true" />
                                    </span>
                                    <span className="bg-primary text-primary-foreground ring-card absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full ring-2">
                                        <option.badgeIcon className="size-3" aria-hidden="true" />
                                    </span>
                                </span>
                                <span className="flex items-center gap-2">
                                    <span
                                        className={cn(
                                            'rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-wide uppercase',
                                            option.official
                                                ? 'bg-positive/10 text-positive'
                                                : 'bg-primary/10 text-primary',
                                        )}
                                    >
                                        {option.badge}
                                    </span>
                                    <span
                                        className={cn(
                                            'flex size-5 items-center justify-center rounded-full border-2',
                                            active
                                                ? 'border-primary bg-primary'
                                                : 'border-border bg-background',
                                        )}
                                        aria-hidden="true"
                                    >
                                        {active && (
                                            <Check className="text-accent size-3" strokeWidth={3} />
                                        )}
                                    </span>
                                </span>
                            </span>
                            <span className="text-foreground relative text-base font-semibold">
                                {option.title}
                            </span>
                            <span className="text-muted-foreground relative mt-2 text-sm leading-relaxed">
                                {option.description}
                            </span>
                            <span className="border-border/60 relative mt-4 flex w-full flex-col gap-2 border-t pt-4">
                                {option.official && (
                                    <span className="text-positive inline-flex items-center gap-1.5 text-xs font-medium">
                                        <ShieldCheck
                                            className="size-3.5 shrink-0"
                                            aria-hidden="true"
                                        />
                                        API Oficial WhatsApp
                                    </span>
                                )}
                                {option.features.map(feature => (
                                    <span
                                        key={feature.text}
                                        className="text-foreground/80 flex items-start gap-2 text-xs"
                                    >
                                        <feature.icon
                                            className="text-primary mt-0.5 size-3.5 shrink-0"
                                            aria-hidden="true"
                                        />
                                        <span>{feature.text}</span>
                                    </span>
                                ))}
                            </span>
                        </button>
                    );
                })}
            </div>
            <div className="flex flex-wrap justify-end gap-3">
                <Button
                    type="button"
                    variant="cancel"
                    size="action"
                    onClick={onBack}
                    disabled={identifying}
                >
                    Voltar
                </Button>
                <Button
                    type="button"
                    variant="save"
                    size="action"
                    disabled={!selected || identifying || connectDisabled}
                    onClick={onConnect}
                >
                    {identifying ? 'Identificando…' : 'Conectar'}
                    <ArrowRight className="text-accent size-4" aria-hidden="true" />
                </Button>
            </div>
        </div>
    );
}
