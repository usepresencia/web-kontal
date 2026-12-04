import { describe, expect, it } from 'vitest';
import { subscriptionPlanLabel, subscriptionSchema } from './subscription';

describe('subscriptionSchema', () => {
    it('aceita o plano e a situação, ou nulos sem assinatura', () => {
        expect(subscriptionSchema.parse({ plan: 'business', status: 'active' })).toEqual({
            plan: 'business',
            status: 'active',
        });
        expect(subscriptionSchema.parse({ plan: null, status: null })).toEqual({
            plan: null,
            status: null,
        });
    });

    it('recusa um plano desconhecido', () => {
        expect(subscriptionSchema.safeParse({ plan: 'enterprise', status: 'active' }).success).toBe(
            false,
        );
    });
});

describe('subscriptionPlanLabel', () => {
    it.each([
        ['trial', 'Período de teste'],
        ['free', 'Grátis'],
        ['pro', 'Kontal Pro'],
        ['team', 'Kontal Equipe'],
        ['business', 'Kontal Empresa'],
    ] as const)('nomeia %s como %s', (plan, label) => {
        expect(subscriptionPlanLabel(plan)).toBe(label);
    });
});
