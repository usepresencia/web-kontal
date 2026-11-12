'use client';

import { fetchCnpjData, type CnpjLookupData } from '@/lib/_utils/document';
import type { Dispatch, SetStateAction } from 'react';
import { useBrasilApiLookup } from './use-brasil-api-lookup';

/** Dados da consulta do CNPJ com as chaves usadas nos formulários. */
function flattenCnpjData(data: CnpjLookupData): Record<string, string> {
    return {
        name: data.name,
        socialReason: data.socialReason,
        openingDate: data.openingDate,
        cnae: data.cnae,
        taxRegime: data.taxRegime,
        email: data.email,
        phone: data.phone,
        'address.zipCode': data.address.zipCode,
        'address.street': data.address.street,
        'address.number': data.address.number,
        'address.complement': data.address.complement,
        'address.neighborhood': data.address.neighborhood,
        'address.city': data.address.city,
        'address.state': data.address.state,
    };
}

const CNPJ_LOOKUP = {
    digitsLength: 14,
    busyMessage: 'Consultando CNPJ…',
    notFoundMessage: 'CNPJ inválido ou não encontrado na BrasilAPI.',
    fetchData: fetchCnpjData,
    flatten: flattenCnpjData,
};

/** Consulta o CNPJ na BrasilAPI quando o número fica completo e preenche os campos vazios do formulário. */
export function useCnpjLookup<T extends Record<string, string>>(
    initialDocument: string | undefined,
    setValues: Dispatch<SetStateAction<T>>,
) {
    return useBrasilApiLookup(initialDocument, setValues, CNPJ_LOOKUP);
}
