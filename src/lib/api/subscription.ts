import { apiFetch } from '@/lib/api/client';
import { subscriptionPlanLabel, subscriptionSchema } from '@/lib/api/schemas/subscription';
import { unstable_rethrow } from 'next/navigation';

/** Nome do plano da empresa corrente; sem assinatura ou com a API indisponível, `undefined`. */
export async function loadPlanLabel(): Promise<string | undefined> {
    try {
        const { plan } = await apiFetch('/company/subscription', subscriptionSchema);
        return plan ? subscriptionPlanLabel(plan) : undefined;
    } catch (error) {
        unstable_rethrow(error);
        return undefined;
    }
}
