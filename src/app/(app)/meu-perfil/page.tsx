import { updateCompanyAction } from '@/actions/companies';
import { CompanyForm } from '@/lib/_components/company-form';
import { NotificationPanel } from '@/lib/_components/notifications/notification-panel';
import { cn } from '@/lib/_utils/cn';
import { parsePageParams } from '@/lib/_utils/pagination';
import { apiFetch } from '@/lib/api/client';
import { companySchema } from '@/lib/api/schemas/company';
import { companyUsersPageSchema } from '@/lib/api/schemas/invitation';
import { notificationPageSchema } from '@/lib/api/schemas/notification';
import { membershipRoleLabel, tenantsSchema } from '@/lib/api/schemas/tenant';
import { requireSession } from '@/lib/auth/session';
import { readTenantId } from '@/lib/auth/session-cookies';
import { FlaskConical, UserRound } from 'lucide-react';
import Link from 'next/link';
import { LogoUpload } from './_components/logo-upload';
import { PersonalDataForm } from './_components/personal-data-form';
import { ProfileSummary } from './_components/profile-summary';
import { ProfileTabs } from './_components/profile-tabs';
import { UsersPanel } from './_components/users-panel';
import { WhatsAppIcon } from './_components/whatsapp-icon';
import { WhatsAppIntegration } from './_components/whatsapp-integration';
import { isWhatsAppConnectedPreview } from './_components/whatsapp-preview';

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
    const allowDevPreview = process.env.NODE_ENV === 'development';
    const previewConnected = isWhatsAppConnectedPreview(query.preview);
    const previewMode = previewConnected && query.tipo === 'qr' ? 'qr' : 'official';
    const section =
        requestedSection === 'whatsapp' ||
        requestedSection === 'dados-pessoais' ||
        requestedSection === 'usuarios' ||
        requestedSection === 'notificacoes'
            ? requestedSection
            : 'empresa';
    const user = await requireSession();
    const company = await apiFetch('/company', companySchema);
    const tenants = await apiFetch('/auth/tenants', tenantsSchema, { tenant: false });
    const tenantId = await readTenantId();
    const role = tenants.find(tenant => tenant.companyId === tenantId)?.role;
    const canEditCompany = role === 'OWNER' || role === 'OPERATIONAL';
    const roleLabel = membershipRoleLabel(role);
    const companyUsers =
        section === 'usuarios'
            ? await apiFetch(
                  `/company/users?${params}&search=${encodeURIComponent(search)}`,
                  companyUsersPageSchema,
              )
            : null;
    const notifications =
        section === 'notificacoes'
            ? await apiFetch(
                  `/notifications?${params}&unreadOnly=${unreadOnly}`,
                  notificationPageSchema,
              )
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
                <ProfileSummary user={user} companyName={company.name} roleLabel={roleLabel} />
                <div className="min-w-0">
                    {section === 'notificacoes' && notifications ? (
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
                                        Prévia de desenvolvimento
                                    </span>
                                    <Link
                                        href={
                                            previewConnected
                                                ? '/meu-perfil?secao=whatsapp'
                                                : '/meu-perfil?secao=whatsapp&preview=conectado'
                                        }
                                        className="text-foreground focus-visible:ring-ring rounded-full px-3 py-2 text-xs font-medium underline underline-offset-4 focus-visible:ring-2"
                                    >
                                        {previewConnected
                                            ? 'Voltar à integração'
                                            : 'Ver número conectado (dev)'}
                                    </Link>
                                </div>
                            )}
                            <WhatsAppIntegration
                                key={`${company.id}-${previewConnected}-${previewMode}`}
                                previewConnected={previewConnected}
                                previewMode={previewMode}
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
