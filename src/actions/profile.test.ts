import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/api/client', () => ({ apiFetch: vi.fn() }));
vi.mock('@/lib/auth/session', () => ({ requireSession: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

import { apiFetch } from '@/lib/api/client';
import { requireSession } from '@/lib/auth/session';
import { revalidatePath } from 'next/cache';
import { updateProfileAction } from './profile';

beforeEach(() => vi.clearAllMocks());

const form = (name = ' Ana Silva ', phone = ' (11) 99999-9999 ') => {
    const data = new FormData();
    data.set('name', name);
    data.set('phone', phone);
    return data;
};

describe('updateProfileAction', () => {
    it('valida os campos antes de atualizar', async () => {
        const result = await updateProfileAction({ ok: false }, form('  '));
        expect(result.ok).toBe(false);
        expect(result.fieldErrors).toHaveProperty('name');
        expect(requireSession).toHaveBeenCalledOnce();
        expect(apiFetch).not.toHaveBeenCalled();
    });

    it('envia apenas nome e telefone para o perfil da sessão e atualiza a sidebar', async () => {
        const data = form();
        data.set('email', 'outro@example.com');
        data.set('userId', 'outro-usuario');
        data.set('platformRole', 'INTERNAL_ADMIN');
        const result = await updateProfileAction({ ok: false }, data);
        expect(result.ok).toBe(true);
        expect(apiFetch).toHaveBeenCalledWith('/auth/me', expect.anything(), {
            method: 'PUT',
            tenant: false,
            body: { name: 'Ana Silva', phone: '(11) 99999-9999' },
        });
        expect(revalidatePath).toHaveBeenCalledWith('/meu-perfil');
        expect(revalidatePath).toHaveBeenCalledWith('/', 'layout');
    });

    it('permite remover o telefone', async () => {
        await updateProfileAction({ ok: false }, form('Ana', ''));
        expect(apiFetch).toHaveBeenCalledWith(
            '/auth/me',
            expect.anything(),
            expect.objectContaining({ body: { name: 'Ana', phone: null } }),
        );
    });
});
