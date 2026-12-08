import { accessToken, sessionEndedFromHere } from '@/lib/auth/current-session';
import { COMPANY_SELECTION_PATH } from '@/lib/auth/paths';
import { readTenantId } from '@/lib/auth/session-cookies';
import { kontalApiUrl } from '@/lib/config/env';
import { redirect } from 'next/navigation';
import 'server-only';
import type { z } from 'zod';
import { ApiError } from './errors';

type ApiFetchInit = {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    /** Envia o X-Tenant-Id da empresa ativa (padrão); desligue para chamadas fora de empresa. */
    tenant?: boolean;
};

type ErrorDetails = { code: string; message: string; fieldErrors: Record<string, string[]> };

/** Mantém só os erros por campo que são listas de texto. */
function readFieldErrors(errors: unknown): Record<string, string[]> {
    if (typeof errors !== 'object' || errors === null) return {};
    return Object.fromEntries(
        Object.entries(errors).filter(
            (entry): entry is [string, string[]] =>
                Array.isArray(entry[1]) && entry[1].every(item => typeof item === 'string'),
        ),
    );
}

/** Lê `code`, `message` e os erros por campo do corpo de erro da api-kontal, quando existirem. */
async function readError(response: Response): Promise<ErrorDetails> {
    try {
        const body = (await response.json()) as {
            code?: unknown;
            message?: unknown;
            errors?: unknown;
        };
        return {
            code: typeof body.code === 'string' ? body.code : `HTTP_${response.status}`,
            message: typeof body.message === 'string' ? body.message : response.statusText,
            fieldErrors: readFieldErrors(body.errors),
        };
    } catch {
        return { code: `HTTP_${response.status}`, message: response.statusText, fieldErrors: {} };
    }
}

/**
 * Chama a api-kontal no servidor com o token da sessão e a empresa ativa e valida a resposta com
 * zod. Sem sessão ou com 401 vai à sessão expirada; demais erros viram ApiError.
 */
export async function apiFetch<S extends z.ZodType>(
    path: string,
    schema: S,
    { method = 'GET', body, tenant = true }: ApiFetchInit = {},
): Promise<z.infer<S>> {
    const token = await accessToken();
    const headers: Record<string, string> = {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
    };
    const tenantId = tenant ? await readTenantId() : null;
    if (tenantId) headers['X-Tenant-Id'] = tenantId;
    const multipart = body instanceof FormData;
    if (body !== undefined && !multipart) headers['Content-Type'] = 'application/json';

    const response = await fetch(`${kontalApiUrl()}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : multipart ? body : JSON.stringify(body),
        cache: 'no-store',
    });

    if (response.status === 401) redirect(await sessionEndedFromHere('recusada'));
    if (!response.ok) {
        const { code, message, fieldErrors } = await readError(response);
        if (code === 'TENANT_REQUIRED') redirect(COMPANY_SELECTION_PATH);
        throw new ApiError(response.status, code, message, fieldErrors);
    }

    const text = response.status === 204 ? '' : await response.text();
    const payload = text === '' ? undefined : (JSON.parse(text) as unknown);
    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
        throw new ApiError(502, 'INVALID_RESPONSE', `Resposta inesperada de ${path}`);
    }
    return parsed.data;
}

type PagedResult<T> = { items: T[]; page: number; pageSize: number; total: number };

/**
 * Busca todas as páginas de uma listagem paginada (até 100 por página, o máximo da api-kontal).
 * Use sempre que precisar da lista inteira, e não só da primeira página.
 */
export async function apiFetchAllPages<S extends z.ZodType<PagedResult<unknown>>>(
    basePath: string,
    schema: S,
): Promise<z.infer<S>['items']> {
    const sep = basePath.includes('?') ? '&' : '?';
    const pageUrl = (page: number) => `${basePath}${sep}page=${page}&pageSize=100`;

    const first = await apiFetch(pageUrl(1), schema);
    const pageCount = Math.ceil(first.total / first.pageSize);
    if (pageCount <= 1) return first.items;

    const rest = await Promise.all(
        Array.from({ length: pageCount - 1 }, (_, i) => apiFetch(pageUrl(i + 2), schema)),
    );
    return [...first.items, ...rest.flatMap(page => page.items)];
}
