import {
    ArrowDownCircle,
    ArrowLeftRight,
    ArrowUpCircle,
    BookOpen,
    BookPlus,
    Building2,
    Coins,
    Home,
    Landmark,
    LineChart,
    ListTree,
    Lock,
    PiggyBank,
    Receipt,
    Repeat,
    Scale,
    Users,
    type LucideIcon,
} from 'lucide-react';

export type NavItem = {
    title: string;
    href: string;
    icon: LucideIcon;
    /** Item exclusivo do administrador da plataforma (`INTERNAL_ADMIN`). */
    platformOnly?: boolean;
};

type NavSection = {
    title: string;
    items: NavItem[];
};

/** Grupos e itens do menu lateral. */
export const NAV_SECTIONS: NavSection[] = [
    {
        title: 'Principal',
        items: [{ title: 'Início', href: '/home', icon: Home }],
    },
    {
        title: 'Operações',
        items: [
            { title: 'Contas a pagar', href: '/operacoes/pagar', icon: ArrowUpCircle },
            { title: 'Contas a receber', href: '/operacoes/receber', icon: ArrowDownCircle },
            { title: 'Movimentações', href: '/operacoes/movimentacoes', icon: ArrowLeftRight },
            { title: 'Transações', href: '/operacoes/transacoes', icon: Receipt },
            { title: 'Parcelamentos', href: '/operacoes/parcelamentos', icon: Repeat },
        ],
    },
    {
        title: 'Contabilidade',
        items: [
            { title: 'Lançamentos contábeis', href: '/contabilidade/lancamentos', icon: BookPlus },
            { title: 'Fechamento', href: '/contabilidade/fechamento', icon: Lock },
        ],
    },
    {
        title: 'Relatórios',
        items: [
            { title: 'DRE', href: '/relatorios/dre', icon: LineChart },
            { title: 'DRE gerencial', href: '/relatorios/dre-gerencial', icon: PiggyBank },
            { title: 'Fluxo de caixa', href: '/relatorios/fluxo-de-caixa', icon: Coins },
            { title: 'Balancete', href: '/relatorios/balancete', icon: Scale },
            { title: 'Balanço', href: '/relatorios/balanco', icon: Landmark },
            { title: 'Livro diário', href: '/relatorios/diario', icon: BookOpen },
            { title: 'Razão', href: '/relatorios/razao', icon: BookOpen },
        ],
    },
    {
        title: 'Plataforma',
        items: [
            {
                title: 'Empresas',
                href: '/plataforma/empresas',
                icon: Building2,
                platformOnly: true,
            },
            {
                title: 'Clientes e fornecedores',
                href: '/cadastros/clientes-fornecedores',
                icon: Users,
            },
            { title: 'Plano de contas', href: '/cadastros/plano-de-contas', icon: ListTree },
        ],
    },
];

/** Filtra os itens por acesso e omite grupos vazios. */
export function visibleSections(isPlatformAdmin: boolean): NavSection[] {
    return NAV_SECTIONS.map(section => ({
        ...section,
        items: section.items.filter(item => isPlatformAdmin || !item.platformOnly),
    })).filter(section => section.items.length > 0);
}
