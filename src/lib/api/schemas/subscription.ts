import { z } from 'zod';

const plans = ['trial', 'free', 'pro', 'team', 'business'] as const;

export const subscriptionSchema = z.object({
    plan: z.enum(plans).nullable(),
    status: z.string().nullable(),
});

export type SubscriptionPlan = (typeof plans)[number];

const PLAN_LABELS: Record<SubscriptionPlan, string> = {
    trial: 'Período de teste',
    free: 'Grátis',
    pro: 'Kontal Pro',
    team: 'Kontal Equipe',
    business: 'Kontal Empresa',
};

export function subscriptionPlanLabel(plan: SubscriptionPlan): string {
    return PLAN_LABELS[plan];
}
