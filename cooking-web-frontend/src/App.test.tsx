import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

describe('App', () => {
    it('サイト名とサブタイトルを表示する', () => {
        render(
            <MemoryRouter>
                <App />
            </MemoryRouter>,
        );

        expect(screen.getByRole('heading', { level: 1, name: 'Alone Cook' })).toBeInTheDocument();
        expect(screen.getByText('一人暮らし向け自炊レシピ検索サイト')).toBeInTheDocument();
    });
});
