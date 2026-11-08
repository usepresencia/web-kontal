import { redirect } from 'next/navigation';

export default async function MyCompanyPage() {
    redirect('/meu-perfil#minha-empresa');
}
