import { FILTER_PILL_CLASS } from '@/lib/_components/filter-field';
import { PillInput, PillSelect } from '@/lib/_components/pill-fields';
import { Button } from '@/lib/_components/ui/button';
import { Upload } from 'lucide-react';
import { useRef } from 'react';

const HEADER_OPTIONS = [
    { value: 'NONE', label: 'Sem cabeçalho' },
    { value: 'TEXT', label: 'Texto' },
    { value: 'IMAGE', label: 'Imagem' },
    { value: 'VIDEO', label: 'Vídeo' },
    { value: 'DOCUMENT', label: 'Documento PDF' },
];

const ACCEPTED_MEDIA: Record<string, string> = {
    IMAGE: 'image/jpeg,image/png',
    VIDEO: 'video/mp4',
    DOCUMENT: 'application/pdf',
};

/** Escolha do tipo de cabeçalho do template, com o texto ou o arquivo de mídia. */
export function WhatsAppTemplateHeaderFields({
    mode,
    text,
    file,
    onModeChange,
    onTextChange,
    onFileChange,
}: {
    mode: string;
    text: string;
    file: File | null;
    onModeChange: (mode: string) => void;
    onTextChange: (text: string) => void;
    onFileChange: (file: File | null) => void;
}) {
    const fileRef = useRef<HTMLInputElement>(null);
    return (
        <>
            <PillSelect
                className={FILTER_PILL_CLASS}
                label="Cabeçalho"
                name="template-header"
                value={mode}
                onChange={value => {
                    onModeChange(value);
                    onFileChange(null);
                }}
                options={HEADER_OPTIONS}
            />
            {mode === 'TEXT' && (
                <PillInput
                    label="Texto do cabeçalho"
                    name="template-header-text"
                    value={text}
                    onChange={e => onTextChange(e.target.value)}
                    maxLength={60}
                    required
                    className={FILTER_PILL_CLASS}
                />
            )}
            {!['NONE', 'TEXT'].includes(mode) && (
                <div className="bg-background rounded-2xl p-4">
                    <label
                        htmlFor="template-media"
                        className="mb-2 flex items-center gap-2 text-sm"
                    >
                        <Upload className="size-4" />
                        Mídia do cabeçalho
                    </label>
                    <input
                        ref={fileRef}
                        id="template-media"
                        type="file"
                        accept={ACCEPTED_MEDIA[mode] ?? 'application/pdf'}
                        onChange={e => onFileChange(e.target.files?.[0] ?? null)}
                        className="sr-only"
                        tabIndex={-1}
                    />
                    <Button
                        type="button"
                        variant="save"
                        size="action"
                        className="max-w-full"
                        onClick={() => fileRef.current?.click()}
                    >
                        <Upload className="text-accent size-4" aria-hidden="true" />
                        <span className="truncate">{file?.name ?? 'Selecionar arquivo'}</span>
                    </Button>
                    <p className="text-muted-foreground mt-2 text-xs">
                        Imagens até 5 MB; vídeos e PDFs até 16 MB. Na edição ou duplicação,
                        selecione o arquivo novamente.
                    </p>
                </div>
            )}
        </>
    );
}
