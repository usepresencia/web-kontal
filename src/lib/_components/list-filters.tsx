import { DropdownSelect } from '@/lib/_components/dropdown-select';
import { FILTER_PILL_CLASS, FilterField } from '@/lib/_components/filter-field';

/** Campo "Buscar" das listagens, enviado pelo formulário de filtros como `search`. */
export function SearchFilterField({
    defaultValue,
    placeholder,
}: {
    defaultValue?: string;
    placeholder: string;
}) {
    return (
        <FilterField label="Buscar">
            <input
                name="search"
                defaultValue={defaultValue ?? ''}
                placeholder={placeholder}
                className={`${FILTER_PILL_CLASS} placeholder:text-muted-foreground focus-visible:ring-ring w-56 text-sm outline-none focus-visible:ring-2`}
            />
        </FilterField>
    );
}

/** Filtro de situação (todos, ativos ou inativos) das listagens, enviado como `isActive`. */
export function ActiveStatusFilterField({ defaultValue }: { defaultValue?: string }) {
    return (
        <FilterField label="Status">
            <DropdownSelect
                name="isActive"
                defaultValue={defaultValue ?? ''}
                className={`${FILTER_PILL_CLASS} w-36`}
                options={[
                    { value: '', label: 'Todos' },
                    { value: 'true', label: 'Ativos' },
                    { value: 'false', label: 'Inativos' },
                ]}
            />
        </FilterField>
    );
}
