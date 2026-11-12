'use client';

import { fetchCepData, type CepLookupData } from '@/lib/_utils/document';
import type { Dispatch, SetStateAction } from 'react';
import { useBrasilApiLookup } from './use-brasil-api-lookup';

/** Dados do CEP com as chaves usadas nos formulários de endereço. */
function flattenCepData(data: CepLookupData): Record<string, string> {
    return {
        'address.zipCode': data.zipCode,
        'address.street': data.street,
        'address.neighborhood': data.neighborhood,
        'address.city': data.city,
        'address.state': data.state,
    };
}

const CEP_LOOKUP = {
    digitsLength: 8,
    busyMessage: 'Consultando CEP…',
    notFoundMessage: 'CEP inválido ou não encontrado na BrasilAPI.',
    fetchData: fetchCepData,
    flatten: flattenCepData,
};

/** Consulta o CEP na BrasilAPI quando o número fica completo e preenche os campos de endereço vazios. */
export function useCepLookup<T extends Record<string, string>>(
    initialZipCode: string | undefined,
    setValues: Dispatch<SetStateAction<T>>,
) {
    return useBrasilApiLookup(initialZipCode, setValues, CEP_LOOKUP);
}
