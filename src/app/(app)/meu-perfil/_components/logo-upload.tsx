'use client';

import { removeLogoAction, uploadLogoAction } from '@/actions/companies';
import { useBusyFlag } from '@/lib/_components/busy-provider';
import { Button } from '@/lib/_components/ui/button';
import { notify, notifyResult } from '@/lib/_utils/notify';
import { Camera, Upload } from 'lucide-react';
import { useRef, useTransition } from 'react';

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_BYTES = 2 * 1024 * 1024;

const LOGO_UPDATED = { title: 'Logo atualizado', message: 'O logo foi atualizado com sucesso.' };
const LOGO_REMOVED = { title: 'Logo removido', message: 'O logo foi removido com sucesso.' };

export function LogoUpload({ logoUrl }: { logoUrl: string | null }) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [pending, startTransition] = useTransition();
    useBusyFlag(pending, 'Enviando logo…');

    const upload = (file: File) => {
        if (!ALLOWED_TYPES.includes(file.type)) {
            notify('error', 'Use uma imagem PNG, JPG ou WEBP.');
            return;
        }
        if (file.size > MAX_BYTES) {
            notify('error', 'A imagem deve ter no máximo 2 MB.');
            return;
        }

        startTransition(async () => {
            try {
                const body = new FormData();
                body.append('file', file);
                const result = await uploadLogoAction(body);
                notifyResult(result, LOGO_UPDATED, 'Não foi possível salvar.');
            } catch {
                notify('error', 'Não foi possível enviar o logo. Tente novamente.');
            }
        });
    };

    const remove = () =>
        startTransition(async () => {
            try {
                const result = await removeLogoAction();
                notifyResult(result, LOGO_REMOVED, 'Não foi possível remover.');
            } catch {
                notify('error', 'Não foi possível remover o logo. Tente novamente.');
            }
        });

    return (
        <div className="border-border/60 bg-background/30 flex flex-col gap-4 rounded-2xl border border-dashed p-4 sm:flex-row sm:items-center sm:p-5">
            <div className="bg-card flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl shadow-sm sm:size-20">
                {logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={logoUrl} alt="Logo da empresa" className="size-full object-cover" />
                ) : (
                    <Camera className="text-muted-foreground size-6" aria-hidden="true" />
                )}
            </div>
            <div className="min-w-0 flex-1">
                <p className="text-foreground font-medium">Logo da empresa</p>
                <p className="text-muted-foreground mt-1 text-xs leading-relaxed sm:text-sm">
                    PNG, JPG ou WEBP, até 2 MB. Recomendado 512 × 512.
                </p>
            </div>
            <div className="flex flex-wrap gap-2">
                <input
                    ref={inputRef}
                    type="file"
                    accept={ALLOWED_TYPES.join(',')}
                    disabled={pending}
                    aria-label="Escolher logo"
                    className="sr-only"
                    onChange={event => {
                        const file = event.target.files?.[0];
                        if (file) upload(file);
                        if (inputRef.current) inputRef.current.value = '';
                    }}
                />
                <Button
                    type="button"
                    variant="save"
                    size="action"
                    disabled={pending}
                    onClick={() => inputRef.current?.click()}
                >
                    <Upload className="text-accent size-4" aria-hidden="true" />
                    {logoUrl ? 'Trocar logo' : 'Enviar logo'}
                </Button>
                {logoUrl && (
                    <Button
                        type="button"
                        variant="cancel"
                        size="action"
                        disabled={pending}
                        onClick={remove}
                    >
                        Remover logo
                    </Button>
                )}
            </div>
        </div>
    );
}
