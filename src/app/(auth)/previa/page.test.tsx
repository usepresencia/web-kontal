// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import LinkPreviewPage from './page';

describe('página de pré-visualização', () => {
    it('apresenta o Kontal e leva ao login', () => {
        render(<LinkPreviewPage />);
        expect(screen.getByRole('heading', { name: 'Kontal' })).toBeTruthy();
        expect(
            screen.getByText('Gestão financeira e contábil para pequenas empresas e escritórios.'),
        ).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Entrar' }).getAttribute('href')).toBe(
            '/api/auth/login',
        );
    });
});
