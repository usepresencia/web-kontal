'use client';

import { FILTER_PILL_CLASS } from '@/lib/_components/filter-field';
import { PillSelect } from '@/lib/_components/pill-fields';
import { Button } from '@/lib/_components/ui/button';
import { ConfirmationDialog } from '@/lib/_components/ui/confirmation-dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/lib/_components/ui/dropdown-menu';
import { cn } from '@/lib/_utils/cn';
import {
    Activity,
    Check,
    CircleHelp,
    Files,
    FileText,
    Gauge,
    MoreVertical,
    ReceiptText,
    RefreshCw,
    ShieldCheck,
    Smartphone,
    Trash2,
    TrendingUp,
} from 'lucide-react';
import { useState } from 'react';
import { AccountingPendingPreview } from './accounting-pending-preview';
import { WhatsAppIcon } from './whatsapp-icon';

/** Dados e interações exclusivamente locais para revisar o estado conectado em desenvolvimento. */
export function WhatsAppConnectedPreview({
    initialMode = 'official',
}: {
    initialMode?: 'official' | 'qr';
}) {
    const [mode, setMode] = useState<string>(initialMode);
    const [tab, setTab] = useState('numbers');
    const [connected, setConnected] = useState(true);
    const [confirmDisconnect, setConfirmDisconnect] = useState(false);
    const [refreshed, setRefreshed] = useState(false);
    const qr = mode === 'qr';

    return (
        <div className="space-y-5">
            <div className="bg-background/60 rounded-xl p-4">
                <p className="text-muted-foreground mb-3 text-xs">
                    Dados de demonstração. As ações desta prévia não alteram conexões reais.
                </p>
                <div className="max-w-xs">
                    <PillSelect
                        name="preview-mode"
                        label="Tipo de conexão da prévia"
                        value={mode}
                        onChange={value => {
                            setMode(value);
                            setTab('numbers');
                        }}
                        options={[
                            { value: 'official', label: 'API oficial da Meta' },
                            { value: 'qr', label: 'QR Code (não oficial)' },
                        ]}
                        className={FILTER_PILL_CLASS}
                    />
                </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 className="font-display text-foreground text-xl font-semibold">
                        WhatsApp {connected ? 'conectado' : 'desconectado'}
                    </h3>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Identifique lançamentos, reúna documentos e acompanhe pendências pelo
                        WhatsApp.
                    </p>
                </div>
                <Button type="button" variant="save" disabled>
                    {tab === 'templates' ? '+ Nova mensagem' : '+ Adicionar número'}
                </Button>
            </div>
            {!qr && (
                <nav
                    aria-label="Visualização da conexão"
                    className="bg-background/70 inline-flex max-w-full gap-1 rounded-full p-1"
                >
                    {[
                        { key: 'numbers', label: 'Conexão', icon: Smartphone },
                        { key: 'templates', label: 'Mensagens', icon: FileText },
                    ].map(({ key, label, icon: Icon }) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => setTab(key)}
                            aria-current={tab === key ? 'page' : undefined}
                            className={cn(
                                'focus-visible:ring-ring flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium focus-visible:ring-2 focus-visible:outline-none',
                                tab === key ? 'bg-primary text-card' : 'text-muted-foreground',
                            )}
                        >
                            <Icon
                                className={cn('size-4', tab === key && 'text-accent')}
                                aria-hidden="true"
                            />
                            {label}
                            {key === 'templates' && <span className="text-xs">2</span>}
                        </button>
                    ))}
                </nav>
            )}
            {tab === 'templates' && !qr ? (
                <div className="space-y-3" aria-label="Mensagens contábeis de demonstração">
                    {[
                        {
                            name: 'identificar_lancamento',
                            title: 'Identificar um lançamento',
                            body: 'Olá! No extrato de novembro, há um Pix de R$ 350,00 em 05/11. Pode informar para quem foi o pagamento e a finalidade?',
                        },
                        {
                            name: 'solicitar_comprovante',
                            title: 'Solicitar um comprovante',
                            body: 'Para completar as informações da transferência de R$ 1.200,00 em 06/11, envie o comprovante e informe a que ela se refere.',
                        },
                    ].map(template => (
                        <article key={template.name} className="bg-background/40 rounded-2xl p-5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h4 className="text-foreground text-sm font-semibold break-all">
                                    {template.title}
                                </h4>
                                <span className="bg-positive/10 text-positive rounded-full px-2 py-1 text-xs">
                                    Aprovado
                                </span>
                            </div>
                            <p className="text-muted-foreground mt-2 text-xs">
                                Utilidade · Português (Brasil) · {template.name}
                            </p>
                            <p className="text-foreground mt-3 text-sm">{template.body}</p>
                        </article>
                    ))}
                </div>
            ) : (
                <>
                    <div className="grid gap-3 sm:grid-cols-3">
                        {[
                            {
                                icon: ReceiptText,
                                label: 'Lançamentos identificados',
                                value: '128',
                                detail: 'Com origem, destino e finalidade esclarecidos',
                            },
                            {
                                icon: Files,
                                label: 'Documentos recebidos',
                                value: '42',
                                detail: 'Comprovantes e documentos reunidos',
                            },
                            {
                                icon: CircleHelp,
                                label: 'Pendências a esclarecer',
                                value: '7',
                                detail: 'Aguardando contexto ou comprovante',
                            },
                        ].map(({ icon: Icon, label, value, detail }) => (
                            <div key={label} className="bg-background/40 rounded-2xl p-4">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="bg-positive/10 flex size-9 items-center justify-center rounded-xl">
                                        <Icon className="text-positive size-4" aria-hidden="true" />
                                    </span>
                                </div>
                                <p className="text-muted-foreground mt-3 text-xs font-medium">
                                    {label}
                                </p>
                                <p className="text-foreground mt-1 text-xl font-semibold">
                                    {value}
                                </p>
                                <p className="text-muted-foreground mt-1 text-[11px] leading-relaxed">
                                    {detail}
                                </p>
                            </div>
                        ))}
                    </div>
                    <AccountingPendingPreview />
                    <div className="from-positive/5 via-card to-card overflow-hidden rounded-2xl bg-linear-to-br shadow-sm">
                        <div className="flex flex-wrap items-center gap-4 p-5">
                            <span className="bg-positive/10 relative flex size-14 shrink-0 items-center justify-center rounded-2xl">
                                <WhatsAppIcon className="text-positive size-6" />
                                {connected && (
                                    <span className="bg-positive ring-card absolute -right-0.5 -bottom-0.5 flex size-4 items-center justify-center rounded-full ring-2">
                                        <Check
                                            className="text-card size-2.5"
                                            strokeWidth={4}
                                            aria-hidden="true"
                                        />
                                    </span>
                                )}
                            </span>
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h4 className="text-foreground text-base font-semibold">
                                        Kontal · Assessor contábil
                                    </h4>
                                    <span
                                        className={cn(
                                            'rounded-full px-2 py-1 text-[11px] font-semibold',
                                            connected
                                                ? 'bg-positive/10 text-positive'
                                                : 'bg-muted/40 text-muted-foreground',
                                        )}
                                    >
                                        {connected ? 'Conectado' : 'Desconectado'}
                                    </span>
                                    <span className="bg-primary/10 text-primary rounded-full px-2 py-1 text-[11px] font-semibold">
                                        {qr ? 'QR Code (não oficial)' : 'API oficial Meta'}
                                    </span>
                                </div>
                                <p className="text-muted-foreground mt-1 font-mono text-sm">
                                    (11) 90000-0000
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    onClick={() => setRefreshed(true)}
                                    aria-label="Atualizar dados da prévia"
                                    className="rounded-xl"
                                >
                                    <RefreshCw className="size-4" aria-hidden="true" />
                                </Button>
                                {!qr && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        disabled
                                        className="rounded-xl"
                                    >
                                        Gerenciar
                                    </Button>
                                )}
                                {connected ? (
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="icon"
                                                aria-label="Opções do número de demonstração"
                                                className="rounded-xl"
                                            >
                                                <MoreVertical className="size-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem
                                                onSelect={() => setConfirmDisconnect(true)}
                                            >
                                                <Trash2 className="mr-2 size-4" />
                                                Desconectar prévia
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                ) : (
                                    <Button type="button" onClick={() => setConnected(true)}>
                                        Reconectar prévia
                                    </Button>
                                )}
                            </div>
                        </div>
                        <dl className="border-border/60 bg-background/40 grid gap-4 border-t px-5 py-4 sm:grid-cols-2 xl:grid-cols-4">
                            {[
                                { label: 'Conectado em', value: '7 de novembro de 2026' },
                                {
                                    label: 'Última sincronização',
                                    value: refreshed ? 'Agora (prévia)' : 'Há 2 min',
                                },
                                { label: 'Assinatura', value: 'Pro (demonstração)' },
                                { label: 'Assessor contábil', value: 'Ativo' },
                            ].map(item => (
                                <div key={item.label}>
                                    <dt className="text-muted-foreground text-[11px] font-medium tracking-wider uppercase">
                                        {item.label}
                                    </dt>
                                    <dd
                                        className={cn(
                                            'mt-1 text-sm font-medium',
                                            item.label === 'Assessor contábil'
                                                ? 'text-positive'
                                                : 'text-foreground',
                                        )}
                                    >
                                        {item.value}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                        {!qr && (
                            <details className="border-border/60 space-y-4 border-t p-5">
                                <summary className="text-foreground focus-visible:ring-ring cursor-pointer rounded-lg text-sm font-semibold focus-visible:ring-2">
                                    Diagnóstico da conexão
                                </summary>
                                <div className="flex items-center gap-2.5">
                                    <Activity className="text-positive size-5" aria-hidden="true" />
                                    <div>
                                        <h4 className="text-foreground text-sm font-semibold">
                                            Saúde do número
                                        </h4>
                                        <p className="text-muted-foreground text-[11px]">
                                            Indicadores de demonstração da Meta
                                        </p>
                                    </div>
                                </div>
                                <div className="grid gap-3 xl:grid-cols-3">
                                    <div className="bg-card rounded-2xl p-4 shadow-sm">
                                        <p className="text-muted-foreground flex items-center gap-2 text-xs">
                                            <Gauge className="text-positive size-4" />
                                            Qualidade do número
                                        </p>
                                        <p className="text-foreground mt-2 font-semibold">
                                            Alta qualidade
                                        </p>
                                        <p className="text-muted-foreground mt-1 text-[11px]">
                                            Baseado nos últimos 7 dias
                                        </p>
                                        <p className="text-positive mt-2 text-xs">
                                            Melhorou em relação a ontem
                                        </p>
                                    </div>
                                    <div className="bg-card rounded-2xl p-4 shadow-sm">
                                        <p className="text-muted-foreground flex items-center gap-2 text-xs">
                                            <ShieldCheck className="text-positive size-4" />
                                            Verificação da empresa
                                        </p>
                                        <p className="text-positive mt-2 font-semibold">
                                            Verificada
                                        </p>
                                        <p className="text-muted-foreground mt-1 text-[11px]">
                                            Meta Business
                                        </p>
                                    </div>
                                    <div className="bg-card rounded-2xl p-4 shadow-sm">
                                        <p className="text-muted-foreground flex items-center gap-2 text-xs">
                                            <TrendingUp className="size-4" />
                                            Limite de mensagens
                                        </p>
                                        <p className="text-foreground mt-2 font-semibold">
                                            1.000/dia
                                        </p>
                                        <div
                                            className="bg-muted/40 mt-3 h-1.5 overflow-hidden rounded-full"
                                            role="meter"
                                            aria-label="Uso do limite de mensagens"
                                            aria-valuenow={240}
                                            aria-valuemin={0}
                                            aria-valuemax={1000}
                                        >
                                            <div className="bg-primary h-full w-[24%] rounded-full" />
                                        </div>
                                        <p className="text-muted-foreground mt-1 text-[11px]">
                                            240 usadas hoje
                                        </p>
                                    </div>
                                </div>
                                <h4 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                                    Alertas da conexão
                                </h4>
                                <div className="bg-positive/10 flex items-start gap-3 rounded-xl p-3">
                                    <Check className="text-positive mt-0.5 size-4 shrink-0" />
                                    <p className="text-foreground text-sm">
                                        Nenhum alerta ativo. Seu número está saudável.
                                    </p>
                                </div>
                            </details>
                        )}
                    </div>
                </>
            )}
            <ConfirmationDialog
                open={confirmDisconnect}
                onOpenChange={setConfirmDisconnect}
                title="Desconectar número de demonstração?"
                description="Isso altera apenas a prévia local. Nenhuma conexão real será modificada."
                confirmLabel="Desconectar"
                onConfirm={() => setConnected(false)}
                variant="destructive"
            />
        </div>
    );
}
