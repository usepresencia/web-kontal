import {
    loadAsaasAccountOptionsAction,
    loadAsaasFeeAccountOptionsAction,
    loadAsaasIntegrationAction,
    loadAsaasReadinessAction,
    loadPendingSettlementsAction,
} from '@/actions/asaas';
import { updateCompanyAction } from '@/actions/companies';
import { CompanyForm } from '@/lib/_components/company-form';
import { NotificationPanel } from '@/lib/_components/notifications/notification-panel';
import { cn } from '@/lib/_utils/cn';
import { parsePageParams } from '@/lib/_utils/pagination';
import { apiFetch } from '@/lib/api/client';
import { companySchema } from '@/lib/api/schemas/company';
import { companyUsersPageSchema } from '@/lib/api/schemas/invitation';
import {
    notificationPageSchema,
    notificationPreferencesSchema,
} from '@/lib/api/schemas/notification';
import {
    eventRulesSchema,
    reminderDeliveriesPageSchema,
    reminderRulesSchema,
} from '@/lib/api/schemas/reminder';
import { membershipRoleLabel, tenantsSchema } from '@/lib/api/schemas/tenant';
import { whatsappConnectionsSchema, whatsappOptionsSchema } from '@/lib/api/schemas/whatsapp';
import { loadPlanLabel } from '@/lib/api/subscription';
import { requireSession } from '@/lib/auth/session';
import { readTenantId } from '@/lib/auth/session-cookies';
import {
    Bell,
    CalendarClock,
    ChevronRight,
    FlaskConical,
    Plug,
    Settings2,
    UserRound,
} from 'lucide-react';
import Link from 'next/link';
import { AsaasIntegrationCard } from './_components/asaas-integration-card';
import { LogoUpload } from './_components/logo-upload';
import { NotificationPreferences } from './_components/notification-preferences';
import { PersonalDataForm } from './_components/personal-data-form';
import { ProfileSummary } from './_components/profile-summary';
import { ProfileTabs } from './_components/profile-tabs';
import { ReminderDeliveries } from './_components/reminder-deliveries';
import { ReminderRulesPanel } from './_components/reminder-rules-panel';
import { UsersPanel } from './_components/users-panel';
import { WhatsAppIcon } from './_components/whatsapp-icon';
import { WhatsAppIntegration } from './_components/whatsapp-integration';
import { isWhatsAppDevMode } from './_utils/whatsapp-preview';

export default async function ProfilePage({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const query = await searchParams;
    const requestedSection = query.secao;
    const { page, pageSize } = parsePageParams(query);
    const first = (value: string | string[] | undefined) =>
        Array.isArray(value) ? value[0] : value;
    const search = first(query.search)?.trim().slice(0, 100) || '';
    const unreadOnly = first(query.unreadOnly) === 'true';
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    const allowDevPreview = isWhatsAppDevMode();
    const previewConnected = allowDevPreview && first(query.preview) === 'conectado';
    const previewMode = allowDevPreview && first(query.tipo) === 'qr' ? 'qr' : 'official';
    const section =
        requestedSection === 'whatsapp' ||
        requestedSection === 'dados-pessoais' ||
        requestedSection === 'usuarios' ||
        requestedSection === 'integracoes' ||
        requestedSection === 'notificacoes'
            ? requestedSection
            : 'empresa';
    const preferencesOpen = section === 'notificacoes' && first(query.painel) === 'preferencias';
    const remindersParam = first(query.painel) === 'lembretes';
    const notificationsParams = new URLSearchParams(params);
    notificationsParams.set('secao', 'notificacoes');
    if (unreadOnly) notificationsParams.set('unreadOnly', 'true');
    const preferencesParams = new URLSearchParams(notificationsParams);
    preferencesParams.set('painel', 'preferencias');
    const remindersParams = new URLSearchParams(notificationsParams);
    remindersParams.set('painel', 'lembretes');
    const user = await requireSession();
    const company = await apiFetch('/company', companySchema);
    const planLabel = await loadPlanLabel();
    const tenants = await apiFetch('/auth/tenants', tenantsSchema, { tenant: false });
    const tenantId = await readTenantId();
    const role = tenants.find(tenant => tenant.companyId === tenantId)?.role;
    const canEditCompany = role === 'OWNER' || role === 'OPERATIONAL';
    const remindersOpen = section === 'notificacoes' && remindersParam && role === 'OWNER';
    const roleLabel = membershipRoleLabel(role);
    const companyUsers =
        section === 'usuarios'
            ? await apiFetch(
                  `/company/users?${params}&search=${encodeURIComponent(search)}`,
                  companyUsersPageSchema,
              )
            : null;
    const notifications =
        section === 'notificacoes' && !preferencesOpen && !remindersOpen
            ? await apiFetch(
                  `/notifications?${params}&unreadOnly=${unreadOnly}`,
                  notificationPageSchema,
              )
            : null;

    const preferences = preferencesOpen
        ? await apiFetch('/notifications/preferences', notificationPreferencesSchema)
        : null;
    const reminders = remindersOpen
        ? await Promise.all([
              apiFetch('/company/reminder-rules', reminderRulesSchema),
              apiFetch('/company/event-rules', eventRulesSchema),
              apiFetch(
                  '/company/reminder-deliveries?page=1&pageSize=10',
                  reminderDeliveriesPageSchema,
              ),
          ])
        : null;
    const asaas = section === 'integracoes' && role === 'OWNER' ? await loadAsaasPanelData() : null;
    const whatsapp =
        section === 'whatsapp' && !allowDevPreview
            ? await Promise.all([
                  apiFetch('/company/whatsapp', whatsappConnectionsSchema),
                  apiFetch('/company/whatsapp/options', whatsappOptionsSchema),
              ])
            : null;
    return (
        <div
            className={cn(
                'bg-card/50 min-h-full w-full p-4 sm:p-6 lg:p-8',
                (section === 'empresa' || section === 'dados-pessoais') &&
                    'pb-[calc(6rem+env(safe-area-inset-bottom))] sm:pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:pb-[calc(6.5rem+env(safe-area-inset-bottom))]',
            )}
        >
            <header className="mb-7 flex flex-wrap items-center justify-between gap-5">
                <div>
                    <h1 className="text-foreground text-2xl font-semibold tracking-tight">
                        Meu perfil
                    </h1>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Sua conta, sua empresa e suas integrações.
                    </p>
                </div>
                <ProfileTabs section={section} />
            </header>
            <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)] xl:grid-cols-[22rem_minmax(0,1fr)]">
                <div className="min-w-0 space-y-6">
                    <ProfileSummary
                        user={user}
                        companyName={company.name}
                        roleLabel={roleLabel}
                        planLabel={planLabel}
                    />
                    {section === 'notificacoes' && (
                        <nav aria-label="Menu de notificações" className="space-y-3">
                            {[
                                {
                                    label: 'Notificações',
                                    icon: Bell,
                                    params: notificationsParams,
                                    active: !preferencesOpen && !remindersOpen,
                                },
                                {
                                    label: 'Preferências de notificação',
                                    icon: Settings2,
                                    params: preferencesParams,
                                    active: preferencesOpen,
                                },
                                ...(role === 'OWNER'
                                    ? [
                                          {
                                              label: 'Lembretes de vencimento',
                                              icon: CalendarClock,
                                              params: remindersParams,
                                              active: remindersOpen,
                                          },
                                      ]
                                    : []),
                            ].map(({ label, icon: Icon, params: itemParams, active }) => (
                                <Link
                                    key={label}
                                    href={`/meu-perfil?${itemParams}`}
                                    scroll={false}
                                    aria-current={active ? 'page' : undefined}
                                    className={cn(
                                        'focus-visible:ring-ring flex min-w-0 items-center gap-3 rounded-2xl p-5 shadow-sm transition-colors outline-none focus-visible:ring-2',
                                        active ? 'bg-primary text-card' : 'bg-card text-foreground',
                                    )}
                                >
                                    <span
                                        className={cn(
                                            'flex size-11 shrink-0 items-center justify-center rounded-2xl',
                                            active ? 'bg-card/10' : 'bg-background/80',
                                        )}
                                    >
                                        <Icon
                                            className={cn('size-5', active && 'text-accent')}
                                            aria-hidden="true"
                                        />
                                    </span>
                                    <span className="font-display min-w-0 flex-1 text-base font-semibold">
                                        {label}
                                    </span>
                                    <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
                                </Link>
                            ))}
                        </nav>
                    )}
                </div>
                <div className="min-w-0">
                    {remindersOpen && reminders ? (
                        <div className="space-y-4">
                            <ReminderRulesPanel rules={reminders[0]} events={reminders[1]} />
                            <ReminderDeliveries initial={reminders[2]} />
                        </div>
                    ) : preferencesOpen && preferences ? (
                        <NotificationPreferences
                            key={JSON.stringify(preferences)}
                            preferences={preferences}
                            phone={user.phone}
                        />
                    ) : section === 'notificacoes' && notifications ? (
                        <div className="bg-card overflow-hidden rounded-2xl shadow-sm">
                            <NotificationPanel page={notifications} unreadOnly={unreadOnly} />
                        </div>
                    ) : section === 'usuarios' && companyUsers ? (
                        <UsersPanel
                            currentUser={{ id: user.id, name: user.name, email: user.email }}
                            page={companyUsers}
                            search={search}
                            canManage={role === 'OWNER'}
                        />
                    ) : section === 'dados-pessoais' ? (
                        <section
                            aria-label="Dados pessoais"
                            className="bg-card rounded-2xl p-5 shadow-sm"
                        >
                            <div className="mb-5 flex items-start gap-3">
                                <span className="bg-background/80 flex size-11 shrink-0 items-center justify-center rounded-2xl">
                                    <UserRound className="size-5" aria-hidden="true" />
                                </span>
                                <div>
                                    <h2 className="font-display text-foreground text-lg font-semibold">
                                        Dados pessoais
                                    </h2>
                                    <p className="text-muted-foreground mt-1 text-sm">
                                        Atualize seu nome e telefone de contato.
                                    </p>
                                </div>
                            </div>
                            <PersonalDataForm user={user} />
                        </section>
                    ) : section === 'integracoes' ? (
                        <section
                            aria-label="Integrações"
                            className="bg-card relative isolate rounded-2xl p-5 shadow-sm"
                        >
                            <div className="mb-5 flex items-start gap-3">
                                <span className="bg-background/80 flex size-11 shrink-0 items-center justify-center rounded-2xl">
                                    <Plug className="size-5" aria-hidden="true" />
                                </span>
                                <div>
                                    <h2 className="font-display text-foreground text-lg font-semibold">
                                        Integrações
                                    </h2>
                                    <p className="text-muted-foreground mt-1 text-sm">
                                        Conecte serviços externos à sua empresa.
                                    </p>
                                </div>
                            </div>
                            {asaas ? (
                                <div className="space-y-3">
                                    <AsaasIntegrationCard
                                        integration={asaas.integration}
                                        accounts={asaas.accounts}
                                        feeAccounts={asaas.feeAccounts}
                                        readiness={asaas.readiness}
                                        pending={asaas.pending}
                                    />
                                </div>
                            ) : (
                                <p className="text-muted-foreground text-sm">
                                    Só o proprietário da empresa gerencia as integrações.
                                </p>
                            )}
                        </section>
                    ) : section === 'whatsapp' ? (
                        <section
                            aria-label="Integração WhatsApp"
                            className="bg-card relative isolate rounded-2xl p-5 shadow-sm"
                        >
                            <div className="mb-5 flex items-start gap-3">
                                <span className="bg-positive/10 flex size-11 shrink-0 items-center justify-center rounded-2xl">
                                    <WhatsAppIcon className="text-positive size-5" />
                                </span>
                                <div>
                                    <h2 className="font-display text-foreground text-lg font-semibold">
                                        WhatsApp
                                    </h2>
                                    <p className="text-muted-foreground mt-1 text-sm">
                                        Seu canal para esclarecer lançamentos e organizar
                                        informações contábeis.
                                    </p>
                                </div>
                            </div>
                            {allowDevPreview && (
                                <div className="bg-background/60 mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl p-3">
                                    <span className="text-muted-foreground flex items-center gap-2 text-xs">
                                        <FlaskConical className="size-4" aria-hidden="true" />
                                        Simulação de desenvolvimento
                                    </span>
                                    <div className="flex flex-wrap gap-2">
                                        {[
                                            {
                                                label: 'Sem conexão (dev)',
                                                href: '/meu-perfil?secao=whatsapp',
                                                active:
                                                    !previewConnected && previewMode === 'official',
                                            },
                                            {
                                                label: 'Meta conectada (dev)',
                                                href: '/meu-perfil?secao=whatsapp&preview=conectado',
                                                active:
                                                    previewConnected && previewMode === 'official',
                                            },
                                            {
                                                label: 'QR Code conectado (dev)',
                                                href: '/meu-perfil?secao=whatsapp&preview=conectado&tipo=qr',
                                                active: previewConnected && previewMode === 'qr',
                                            },
                                        ].map(item => (
                                            <Link
                                                key={item.label}
                                                href={item.href}
                                                aria-current={item.active ? 'page' : undefined}
                                                className={cn(
                                                    'focus-visible:ring-ring rounded-full px-3 py-2 text-xs font-medium focus-visible:ring-2',
                                                    item.active
                                                        ? 'bg-primary text-card'
                                                        : 'text-foreground underline underline-offset-4',
                                                )}
                                            >
                                                {item.label}
                                            </Link>
                                        ))}
                                    </div>
                                </div>
                            )}
                            <WhatsAppIntegration
                                key={`${company.id}-${previewConnected}-${previewMode}-${whatsapp?.[0].map(connection => `${connection.id}-${connection.status}`).join() ?? ''}`}
                                connections={whatsapp?.[0] ?? []}
                                options={whatsapp?.[1] ?? { evolutionAvailable: false, meta: null }}
                                canManage={role === 'OWNER'}
                                previewMode={previewMode}
                                previewConnected={previewConnected}
                            />
                        </section>
                    ) : (
                        <>
                            {!canEditCompany && (
                                <p className="text-muted-foreground mb-4 text-sm">
                                    Seu acesso permite apenas consultar os dados da empresa.
                                </p>
                            )}
                            <fieldset disabled={!canEditCompany} className="min-w-0">
                                <CompanyForm
                                    key={company.id}
                                    action={updateCompanyAction}
                                    company={company}
                                    layout="profile"
                                    logoSlot={<LogoUpload logoUrl={company.logoUrl} />}
                                />
                            </fieldset>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

/** Dados da aba Integrações: a conexão atual, as contas de caixa e o que ainda precisa de correção. */
async function loadAsaasPanelData() {
    const [integration, accounts, feeAccounts] = await Promise.all([
        loadAsaasIntegrationAction(),
        loadAsaasAccountOptionsAction(),
        loadAsaasFeeAccountOptionsAction(),
    ]);
    const [readiness, pending] = integration
        ? await Promise.all([loadAsaasReadinessAction(), loadPendingSettlementsAction()])
        : [[], []];
    return { integration, accounts, feeAccounts, readiness, pending };
}
