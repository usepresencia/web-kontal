// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LogoUpload } from './logo-upload';
const { upload, remove, notify, notifyResult } = vi.hoisted(() => ({
    upload: vi.fn(),
    remove: vi.fn(),
    notify: vi.fn(),
    notifyResult: vi.fn(),
}));
vi.mock('@/actions/companies', () => ({ uploadLogoAction: upload, removeLogoAction: remove }));
vi.mock('@/lib/_utils/notify', () => ({ notify, notifyResult }));
vi.mock('@/lib/_components/busy-provider', () => ({ useBusyFlag: vi.fn() }));
beforeEach(() => {
    vi.clearAllMocks();
    upload.mockResolvedValue({ ok: true });
});
afterEach(cleanup);
async function choose(file: File) {
    await act(async () =>
        fireEvent.change(screen.getByLabelText('Escolher logo'), { target: { files: [file] } }),
    );
}
describe('LogoUpload', () => {
    it('envia o arquivo para validação e upload no servidor', async () => {
        render(<LogoUpload logoUrl={null} />);
        await choose(new File(['png'], 'logo.png', { type: 'image/png' }));
        await waitFor(() => expect(upload).toHaveBeenCalledOnce());
        expect(upload.mock.calls[0][0].get('file').name).toBe('logo.png');
        expect(notifyResult).toHaveBeenCalledWith(
            { ok: true },
            expect.anything(),
            expect.anything(),
        );
    });
    it('recusa arquivo grande no cliente como feedback', async () => {
        render(<LogoUpload logoUrl={null} />);
        await choose(
            new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' }),
        );
        expect(upload).not.toHaveBeenCalled();
        expect(notify).toHaveBeenCalledWith('error', 'A imagem deve ter no máximo 2 MB.');
    });
    it('libera o botão após falha de upload', async () => {
        upload.mockRejectedValueOnce(new Error('offline'));
        render(<LogoUpload logoUrl={null} />);
        await choose(new File(['png'], 'logo.png', { type: 'image/png' }));
        await waitFor(() =>
            expect(notify).toHaveBeenCalledWith(
                'error',
                'Não foi possível enviar o logo. Tente novamente.',
            ),
        );
        expect(
            (screen.getByRole('button', { name: 'Enviar logo' }) as HTMLButtonElement).disabled,
        ).toBe(false);
    });
    it('informa falha de remoção', async () => {
        remove.mockRejectedValueOnce(new Error('offline'));
        render(<LogoUpload logoUrl="https://example.test/logo.png" />);
        await act(async () =>
            fireEvent.click(screen.getByRole('button', { name: 'Remover logo' })),
        );
        expect(notify).toHaveBeenCalledWith(
            'error',
            'Não foi possível remover o logo. Tente novamente.',
        );
    });
});
