/** Trecho de uma linha da mensagem, com o estilo que o WhatsApp aplica. */
export interface FormattedSegment {
    text: string;
    bold: boolean;
    italic: boolean;
}

const MARKUP = /(\*[^*\n]+\*|_[^_\n]+_)/;

/** Trechos da linha, com `*negrito*` e `_itálico_` como o WhatsApp mostra. */
function lineSegments(line: string, bold: boolean): FormattedSegment[] {
    return line
        .split(MARKUP)
        .filter(Boolean)
        .map(part => {
            const marker = part.length > 2 && part[0] === part.at(-1) ? part[0] : null;
            if (marker === '*') return { text: part.slice(1, -1), bold: true, italic: false };
            if (marker === '_') return { text: part.slice(1, -1), bold, italic: true };
            return { text: part, bold, italic: false };
        });
}

/**
 * Linhas da mensagem como o Kontal envia: sem cabeçalho, a primeira linha do corpo é o título, em
 * negrito; as demais seguem o negrito e o itálico marcados no texto.
 */
export function formatWhatsAppBody(body: string, hasHeader: boolean): FormattedSegment[][] {
    return body.split('\n').map((line, index) => lineSegments(line, !hasHeader && index === 0));
}
