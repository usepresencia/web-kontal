// @vitest-environment jsdom
import { BusyProvider } from '@/lib/_components/busy-provider';
import { CompanyForm } from '@/lib/_components/company-form';
import type { Company } from '@/lib/api/schemas/company';
import type { Me } from '@/lib/api/schemas/session';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { updateProfileAction } = vi.hoisted(() => ({ updateProfileAction: vi.fn() }));
vi.mock('@/actions/profile', () => ({ updateProfileAction }));

import { PersonalDataForm } from './personal-data-form';

const user: Me = {
    id: 'u1',
    firebaseUid: 'f1',
    name: 'Ana',
    email: 'ana@example.com',
    phone: '11999999999',
    avatarUrl: null,
    isPlatformUser: false,
    platformRole: null,
};
const company: Company = {
    id: 'c1',
    name: 'Empresa Teste',
    socialReason: 'Empresa Teste Ltda',
    cnpj: '23456789000195',
    openingDate: '2022-07-01',
    cnae: '4751-2/01',
    taxRegime: 'Simples Nacional',
    email: 'contato@example.com',
    phone: '11977776666',
    logoUrl: null,
    isActive: true,
    createdAt: '2022-07-01T00:00:00Z',
    address: {
        zipCode: '04538132',
        street: 'Av. Teste',
        number: '100',
        complement: null,
        neighborhood: 'Centro',
        city: 'São Paulo',
        state: 'SP',
    },
};

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

async function submitForm(input: HTMLElement) {
    await act(async () => {
        fireEvent.submit(input.closest('form')!);
    });
}

describe('máscara de telefone dos formulários do perfil', () => {
    it('formata o telefone do perfil em tempo real, inclusive o já salvo', () => {
        render(
            <BusyProvider>
                <PersonalDataForm user={user} />
            </BusyProvider>,
        );
        const phone = screen.getByLabelText('Telefone') as HTMLInputElement;
        expect(phone.value).toBe('(11) 99999-9999');
        fireEvent.change(phone, { target: { value: '1130004' } });
        expect(phone.value).toBe('(11) 3000-4');
        fireEvent.change(phone, { target: { value: '11987654321999' } });
        expect(phone.value).toBe('(11) 98765-4321');
    });
});

describe('cancelar alterações do perfil', () => {
    it('restaura dados pessoais, limpa o erro e permite uma nova submissão sem o estado anterior', async () => {
        updateProfileAction.mockResolvedValue({
            ok: false,
            fieldErrors: { phone: ['Telefone inválido'] },
        });
        render(
            <BusyProvider>
                <PersonalDataForm user={user} />
            </BusyProvider>,
        );
        fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Nome não salvo' } });
        fireEvent.change(screen.getByLabelText('Telefone'), { target: { value: 'inválido' } });
        await submitForm(screen.getByLabelText('Telefone'));
        await screen.findByRole('alert');

        fireEvent.click(screen.getByRole('button', { name: /^Cancelar$/ }));
        await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
        expect((screen.getByLabelText('Nome') as HTMLInputElement).value).toBe(user.name);
        expect((screen.getByLabelText('Telefone') as HTMLInputElement).value).toBe(
            '(11) 99999-9999',
        );
        expect(
            (screen.getByRole('button', { name: 'Salvar alterações' }) as HTMLButtonElement)
                .disabled,
        ).toBe(true);

        fireEvent.change(screen.getByLabelText('Telefone'), {
            target: { value: 'outro inválido' },
        });
        await submitForm(screen.getByLabelText('Telefone'));
        await screen.findByRole('alert');
        expect(updateProfileAction).toHaveBeenCalledTimes(2);
        expect(updateProfileAction.mock.calls[1][0]).toEqual({ ok: false });
    });

    it('restaura a empresa e limpa o erro sem perder o valor da data', async () => {
        const saveCompany = vi
            .fn()
            .mockResolvedValue({ ok: false, fieldErrors: { name: ['Nome obrigatório'] } });
        render(
            <BusyProvider>
                <CompanyForm action={saveCompany} company={company} layout="profile" />
            </BusyProvider>,
        );
        fireEvent.change(screen.getByLabelText('Nome fantasia'), { target: { value: '   ' } });
        await submitForm(screen.getByLabelText('Nome fantasia'));
        await screen.findByRole('alert');

        fireEvent.click(screen.getByRole('button', { name: /^Cancelar$/ }));
        await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
        expect((screen.getByLabelText('Nome fantasia') as HTMLInputElement).value).toBe(
            company.name,
        );
        expect(
            (document.querySelector('input[name="openingDate"]') as HTMLInputElement).value,
        ).toBe(company.openingDate);
        expect(saveCompany).toHaveBeenCalledTimes(1);
    });
});
