import type { FormState } from '@/lib/_utils/form';
import { unstable_rethrow } from 'next/navigation';
import 'server-only';
import { ApiError } from './errors';
import { stateFromApiError } from './form-state';
export type WhatsAppResult<T> = { ok: true; data: T } | (FormState & { ok: false });
export async function whatsappActionResult<T>(run: () => Promise<T>): Promise<WhatsAppResult<T>> {
    if (process.env.NODE_ENV === 'development')
        return {
            ok: false,
            message:
                'No desenvolvimento, use a simulação do WhatsApp. Conexões reais estão desativadas.',
        };
    try {
        return { ok: true, data: await run() };
    } catch (error) {
        unstable_rethrow(error);
        if (error instanceof ApiError && error.status < 500)
            return { ...stateFromApiError(error), ok: false };
        return {
            ok: false,
            message: 'Não foi possível concluir a operação no WhatsApp. Tente novamente.',
        };
    }
}
