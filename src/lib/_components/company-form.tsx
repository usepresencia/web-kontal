'use client';

import { ConfirmSubmitButton } from '@/lib/_components/confirm-submit-button';
import { FILTER_PILL_CLASS } from '@/lib/_components/filter-field';
import { FormActions } from '@/lib/_components/form-actions';
import { FormPendingOverlay } from '@/lib/_components/form-pending-overlay';
import { FieldError, PillInput } from '@/lib/_components/pill-fields';
import { Button } from '@/lib/_components/ui/button';
import { useActionToast } from '@/lib/_hooks/use-action-toast';
import { useCepLookup } from '@/lib/_hooks/use-cep-lookup';
import { useCnpjLookup } from '@/lib/_hooks/use-cnpj-lookup';
import { maskCep, maskCnpj, maskPhone } from '@/lib/_utils/document';
import { INITIAL_FORM_STATE, type FormState } from '@/lib/_utils/form';
import type { Company } from '@/lib/api/schemas/company';
import { Building2, MapPin, Save } from 'lucide-react';
import { useActionState, useEffect, useState, type ComponentProps, type ReactNode } from 'react';

type CompanyFormProps = {
    action: (state: FormState, formData: FormData) => Promise<FormState>;
    company?: Company;
    layout?: 'default' | 'profile';
    logoSlot?: ReactNode;
    /** Chamado depois que a empresa é salva. */
    onSuccess?: () => void;
};

const SECTION_CLASS = 'text-muted-foreground pl-4 text-xs font-semibold tracking-wide uppercase';

type CompanyFormValues = {
    name: string;
    socialReason: string;
    cnpj: string;
    openingDate: string;
    cnae: string;
    taxRegime: string;
    email: string;
    phone: string;
    'address.zipCode': string;
    'address.street': string;
    'address.number': string;
    'address.complement': string;
    'address.neighborhood': string;
    'address.city': string;
    'address.state': string;
};

export function CompanyForm(props: CompanyFormProps) {
    const [resetVersion, setResetVersion] = useState(0);
    return (
        <CompanyFormContent
            {...props}
            key={`${props.company?.id ?? 'new'}-${resetVersion}`}
            onReset={() => setResetVersion(version => version + 1)}
        />
    );
}

function CompanyFormContent({
    action,
    company,
    onSuccess,
    layout = 'default',
    logoSlot,
    onReset,
}: CompanyFormProps & { onReset: () => void }) {
    const [state, formAction, pending] = useActionState(action, INITIAL_FORM_STATE);
    useActionToast(state);
    const initialValues = (): CompanyFormValues => ({
        name: company?.name ?? '',
        socialReason: company?.socialReason ?? '',
        cnpj: maskCnpj(company?.cnpj ?? ''),
        openingDate: company?.openingDate ?? '',
        cnae: company?.cnae ?? '',
        taxRegime: company?.taxRegime ?? '',
        email: company?.email ?? '',
        phone: maskPhone(company?.phone ?? ''),
        'address.zipCode': maskCep(company?.address.zipCode ?? ''),
        'address.street': company?.address.street ?? '',
        'address.number': company?.address.number ?? '',
        'address.complement': company?.address.complement ?? '',
        'address.neighborhood': company?.address.neighborhood ?? '',
        'address.city': company?.address.city ?? '',
        'address.state': company?.address.state ?? '',
    });
    const [values, setValues] = useState<CompanyFormValues>(initialValues);
    const lookup = useCnpjLookup(company?.cnpj, setValues);
    const cepLookup = useCepLookup(company?.address.zipCode, setValues);

    const errors = (field: string) => state.fieldErrors?.[field];

    const setField = (name: keyof CompanyFormValues, value: string) => {
        setValues(prev => ({ ...prev, [name]: value }));
    };

    const handleCnpjChange = (raw: string) => {
        const masked = maskCnpj(raw);
        setField('cnpj', masked);
        lookup(masked.replace(/\D/g, ''));
    };

    const handleZipCodeChange = (raw: string) => {
        const masked = maskCep(raw);
        setField('address.zipCode', masked);
        cepLookup(masked.replace(/\D/g, ''));
    };

    const field = (
        label: string,
        name: keyof CompanyFormValues,
        extra: Partial<ComponentProps<typeof PillInput>> = {},
    ) => (
        <PillInput
            className={FILTER_PILL_CLASS}
            label={label}
            name={name}
            value={values[name]}
            onChange={event => setField(name, event.target.value)}
            errors={errors(name)}
            {...extra}
        />
    );

    useEffect(() => {
        if (state.ok) onSuccess?.();
    }, [state, onSuccess]);

    const companyFields = (
        <div
            className={
                layout === 'profile'
                    ? 'grid gap-4 sm:grid-cols-2'
                    : 'grid grid-cols-1 gap-3 sm:grid-cols-2'
            }
        >
            {field('Nome fantasia', 'name', { required: true })}
            {field('Razão social', 'socialReason', { required: true })}
            {field('CNPJ', 'cnpj', {
                inputMode: 'numeric',
                placeholder: '00.000.000/0000-00',
                maxLength: 18,
                required: true,
                onChange: event => handleCnpjChange(event.target.value),
            })}
            {field('Data de abertura', 'openingDate', { type: 'date' })}
            {field('CNAE', 'cnae', { required: true })}
            {field('Regime tributário', 'taxRegime', { required: true })}
            {field('E-mail', 'email', { type: 'email', required: true })}
            {field('Telefone', 'phone', {
                type: 'tel',
                inputMode: 'tel',
                placeholder: '(00) 00000-0000',
                maxLength: 15,
                required: true,
                onChange: event => setField('phone', maskPhone(event.target.value)),
            })}
        </div>
    );
    const addressFields = (
        <div
            className={
                layout === 'profile'
                    ? 'grid gap-4 sm:grid-cols-6'
                    : 'grid grid-cols-1 gap-3 sm:grid-cols-2'
            }
        >
            <div className={layout === 'profile' ? 'sm:col-span-2' : undefined}>
                {field('CEP', 'address.zipCode', {
                    inputMode: 'numeric',
                    placeholder: '00000-000',
                    maxLength: 9,
                    required: true,
                    onChange: event => handleZipCodeChange(event.target.value),
                })}
            </div>
            <div className={layout === 'profile' ? 'sm:col-span-4' : undefined}>
                {field('Rua', 'address.street', { required: true })}
            </div>
            <div className={layout === 'profile' ? 'sm:col-span-2' : undefined}>
                {field('Número', 'address.number', { required: true })}
            </div>
            <div className={layout === 'profile' ? 'sm:col-span-4' : undefined}>
                {field('Complemento', 'address.complement')}
            </div>
            <div className={layout === 'profile' ? 'sm:col-span-2' : undefined}>
                {field('Bairro', 'address.neighborhood', { required: true })}
            </div>
            <div className={layout === 'profile' ? 'sm:col-span-3' : undefined}>
                {field('Cidade', 'address.city', { required: true })}
            </div>
            {field('UF', 'address.state', { maxLength: 2, required: true })}
        </div>
    );

    return (
        <form
            action={formAction}
            className={layout === 'profile' ? 'flex flex-col gap-6' : 'space-y-4'}
        >
            <FormPendingOverlay message="Salvando empresa…" />
            {layout === 'profile' ? (
                <>
                    <section
                        id="minha-empresa"
                        aria-label="Minha empresa"
                        className="bg-card rounded-2xl p-5 shadow-sm"
                    >
                        <div className="mb-5 flex items-start gap-3">
                            <span className="bg-background/80 flex size-11 shrink-0 items-center justify-center rounded-2xl">
                                <Building2 className="size-5" aria-hidden="true" />
                            </span>
                            <div>
                                <h2 className="font-display text-foreground text-lg font-semibold">
                                    Minha empresa
                                </h2>
                                <p className="text-muted-foreground mt-1 text-sm">
                                    Dados e logo da empresa selecionada.
                                </p>
                            </div>
                        </div>
                        {logoSlot && <div className="mb-5">{logoSlot}</div>}
                        {companyFields}
                    </section>
                    <section
                        aria-label="Endereço da empresa"
                        className="bg-card rounded-2xl p-5 shadow-sm"
                    >
                        <div className="mb-5 flex items-start gap-3">
                            <span className="bg-background/80 flex size-11 shrink-0 items-center justify-center rounded-2xl">
                                <MapPin className="size-5" aria-hidden="true" />
                            </span>
                            <div>
                                <h2 className="font-display text-foreground text-lg font-semibold">
                                    Endereço
                                </h2>
                                <p className="text-muted-foreground mt-1 text-sm">
                                    Localização fiscal da empresa.
                                </p>
                            </div>
                        </div>
                        {addressFields}
                        <FieldError errors={errors('address')} />
                    </section>
                </>
            ) : (
                <>
                    <p className={SECTION_CLASS}>Dados da empresa</p>
                    {companyFields}
                    <p className={SECTION_CLASS}>Endereço</p>
                    {addressFields}
                    <FieldError errors={errors('address')} />
                </>
            )}
            <FormActions fixed={layout === 'profile'}>
                {layout === 'profile' && (
                    <Button
                        type="button"
                        variant="cancel"
                        size="action"
                        disabled={pending}
                        onClick={onReset}
                    >
                        Cancelar
                    </Button>
                )}
                <ConfirmSubmitButton
                    confirmTitle={company ? 'Atualizar empresa' : 'Cadastrar empresa'}
                    confirmDescription="Confirmar e salvar as informações da empresa?"
                    confirmLabel={layout === 'profile' ? 'Salvar alterações' : 'Confirmar'}
                    appearance={layout === 'profile' ? 'save' : 'default'}
                    disabled={pending}
                    className={
                        layout === 'profile'
                            ? undefined
                            : 'bg-accent text-accent-foreground hover:bg-accent/90 h-10 rounded-full px-6 font-semibold'
                    }
                >
                    {layout === 'profile' && (
                        <Save className="text-accent size-4" aria-hidden="true" />
                    )}
                    {pending
                        ? 'Salvando…'
                        : layout === 'profile'
                          ? 'Salvar alterações'
                          : company
                            ? 'Atualizar empresa'
                            : 'Cadastrar empresa'}
                </ConfirmSubmitButton>
            </FormActions>
        </form>
    );
}
