import { z } from 'zod';

export const tenantSchema = z.object({
    companyId: z.string(),
    name: z.string(),
    role: z.string(),
    isActive: z.boolean(),
});

export const tenantsSchema = z.array(tenantSchema);

export type Tenant = z.infer<typeof tenantSchema>;

export const MEMBERSHIP_ROLE_LABELS = {
    OWNER: 'Proprietário',
    OPERATIONAL: 'Operacional',
    ACCOUNTANT: 'Contador',
    SUPPORT: 'Suporte',
} as const;

export const MEMBERSHIP_ROLE_OPTIONS = Object.entries(MEMBERSHIP_ROLE_LABELS).map(
    ([value, label]) => ({ value, label }),
);

export function membershipRoleLabel(role: string | undefined): string {
    return role && Object.hasOwn(MEMBERSHIP_ROLE_LABELS, role)
        ? MEMBERSHIP_ROLE_LABELS[role as keyof typeof MEMBERSHIP_ROLE_LABELS]
        : 'Membro';
}
