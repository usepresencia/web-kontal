import { getFullJournalReportAction } from '@/actions/reports';
import { ReportPage } from '@/app/(app)/relatorios/_components/report-page';
import { journalSections } from '@/app/(app)/relatorios/_utils/report-builders';
import { EmptyState } from '@/lib/_components/empty-state';
import { parsePeriodParams } from '@/lib/_utils/dates';
import { formatDate } from '@/lib/_utils/title-labels';
import { apiFetch } from '@/lib/api/client';
import { dailyJournalSchema } from '@/lib/api/schemas/reports';
import { ReportFilters } from '../_components/report-filters';
import { SimplePagination } from '../_components/simple-pagination';
import { periodLabel } from '../_utils/report-rows';

const PAGE_SIZE = 7;

export default async function DailyJournalPage({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const query = await searchParams;
    const { start, end } = parsePeriodParams(query, new Date());
    const rawPage = Array.isArray(query.page) ? query.page[0] : query.page;
    const page = rawPage && /^[1-9]\d*$/.test(rawPage) ? Number(rawPage) : 1;

    const journal = await apiFetch(
        `/reports/daily-journal?start=${start}&end=${end}&page=${page}&pageSize=${PAGE_SIZE}`,
        dailyJournalSchema,
    );

    const sections = journalSections(journal.items);

    return (
        <ReportPage
            subtitle="Todos os lançamentos do período, dia a dia, com débitos e créditos"
            report={{
                title: 'Livro diário',
                period: periodLabel(start, end, formatDate),
                filename: `livro-diario-${start}-a-${end}`,
                sections,
            }}
            filters={<ReportFilters mode="period" start={start} end={end} />}
            loadFullReport={getFullJournalReportAction.bind(null, start, end)}
            empty={<EmptyState title="Nenhum lançamento no período" />}
            footer={
                <SimplePagination
                    page={journal.page}
                    pageSize={journal.pageSize}
                    total={journal.total}
                />
            }
        />
    );
}
