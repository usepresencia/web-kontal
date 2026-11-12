// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useMetaSignup } from './use-meta-signup';

const { authorize } = vi.hoisted(() => ({ authorize: vi.fn() }));
vi.mock('@/actions/whatsapp', () => ({ authorizeMetaAction: authorize }));

const OPTIONS = { appId: '123', configId: '456', version: 'v23.0' };
const AUTHORIZATION = {
    connectionId: '11111111-1111-4111-8111-111111111111',
    state: 'a'.repeat(64),
};
const init = vi.fn();
const login = vi.fn();

const setup = (enabled = true) => {
    const onComplete = vi.fn().mockResolvedValue(undefined);
    const onError = vi.fn();
    const hook = renderHook(() => useMetaSignup(OPTIONS, enabled, onComplete, onError));
    return { ...hook, onComplete, onError };
};
const post = (data: unknown, origin = 'https://www.facebook.com') =>
    act(() => {
        window.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(data), origin }));
    });

beforeEach(() => {
    vi.clearAllMocks();
    authorize.mockResolvedValue({ ok: true, data: AUTHORIZATION });
    window.FB = { init, login };
});
afterEach(() => {
    cleanup();
    delete window.FB;
});

describe('useMetaSignup', () => {
    it('não prepara a conexão enquanto estiver desabilitado', () => {
        const { result } = setup(false);
        expect(result.current.ready).toBe(false);
        expect(authorize).not.toHaveBeenCalled();
    });
    it('inicializa o SDK e fica pronto depois da autorização', async () => {
        const { result } = setup();
        await waitFor(() => expect(result.current.ready).toBe(true));
        expect(init).toHaveBeenCalledWith(
            expect.objectContaining({ appId: '123', version: 'v23.0', cookie: false }),
        );
        expect(result.current.preparing).toBe(false);
    });
    it('avisa o erro quando a autorização é recusada', async () => {
        authorize.mockResolvedValue({ ok: false, message: 'Meta indisponível' });
        const { result, onError } = setup();
        await waitFor(() => expect(onError).toHaveBeenCalledWith('Meta indisponível'));
        expect(result.current.ready).toBe(false);
        expect(result.current.error).toBe('Meta indisponível');
    });
    it('conclui a conexão com o código do login e o número escolhido na Meta', async () => {
        login.mockImplementation(callback => callback({ authResponse: { code: 'codigo' } }));
        const { result, onComplete } = setup();
        await waitFor(() => expect(result.current.ready).toBe(true));
        act(() => result.current.connect());
        await post({
            type: 'WA_EMBEDDED_SIGNUP',
            event: 'FINISH',
            data: { phone_number_id: '123456', waba_id: '654321' },
        });
        await waitFor(() =>
            expect(onComplete).toHaveBeenCalledWith({
                ...AUTHORIZATION,
                code: 'codigo',
                phoneNumberId: '123456',
                wabaId: '654321',
            }),
        );
    });
    it('ignora mensagens de origens não confiáveis', async () => {
        login.mockImplementation(callback => callback({ authResponse: { code: 'codigo' } }));
        const { result, onComplete } = setup();
        await waitFor(() => expect(result.current.ready).toBe(true));
        act(() => result.current.connect());
        await post(
            {
                type: 'WA_EMBEDDED_SIGNUP',
                event: 'FINISH',
                data: { phone_number_id: '123456', waba_id: '654321' },
            },
            'https://malicioso.example',
        );
        expect(onComplete).not.toHaveBeenCalled();
    });
    it('avisa quando o login é cancelado e libera o botão', async () => {
        login.mockImplementation(callback => callback({}));
        const { result, onError } = setup();
        await waitFor(() => expect(result.current.ready).toBe(true));
        act(() => result.current.connect());
        expect(onError).toHaveBeenCalledWith('A conexão com a Meta foi cancelada.');
        expect(result.current.loading).toBe(false);
    });
    it('avisa quando a Meta informa cancelamento no fluxo embutido', async () => {
        login.mockImplementation(() => undefined);
        const { result, onError } = setup();
        await waitFor(() => expect(result.current.ready).toBe(true));
        act(() => result.current.connect());
        await post({ type: 'WA_EMBEDDED_SIGNUP', event: 'CANCEL' });
        expect(onError).toHaveBeenCalledWith(
            'A conexão com a Meta foi cancelada ou não pôde ser concluída.',
        );
    });
});
