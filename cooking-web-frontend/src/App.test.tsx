import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from './App';
import { createFakeInventoryApi, getListedNames } from './testUtils/fakeInventoryApi';

const renderApp = () =>
    render(
        <MemoryRouter>
            <App />
        </MemoryRouter>,
    );

describe('App', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('サイト名とサブタイトルを表示する', async () => {
        vi.stubGlobal('fetch', createFakeInventoryApi());
        renderApp();

        expect(screen.getByRole('heading', { level: 1, name: 'Alone Cook' })).toBeInTheDocument();
        expect(screen.getByText('一人暮らし向け自炊レシピ検索サイト')).toBeInTheDocument();
        expect(await screen.findByText('まだ在庫に食材が追加されていません。')).toBeInTheDocument();
    });

    it('追加した食材が、画面を開き直しても残る', async () => {
        vi.stubGlobal('fetch', createFakeInventoryApi(['トマト']));
        const first = renderApp();
        await screen.findByText('トマト');

        await userEvent.type(screen.getByPlaceholderText('食材を追加'), 'にんじん');
        await userEvent.click(screen.getByRole('button', { name: '追加' }));
        await screen.findByText('にんじん');
        first.unmount();

        const { container } = renderApp();
        expect(screen.getByText('読み込み中...')).toBeInTheDocument();
        await waitFor(() => expect(getListedNames(container)).toEqual(['トマト', 'にんじん']));
        expect(screen.getByText('🥕')).toBeInTheDocument();
    });

    it('同名の在庫が複数あっても、削除した1件だけが消え、開き直しても戻らない', async () => {
        vi.stubGlobal('fetch', createFakeInventoryApi(['にんじん', 'トマト', 'にんじん']));
        const first = renderApp();
        await screen.findByText('トマト');

        await userEvent.click(screen.getAllByRole('button', { name: '削除' })[0]);
        await waitFor(() => expect(getListedNames(first.container)).toEqual(['トマト', 'にんじん']));
        first.unmount();

        const { container } = renderApp();
        await waitFor(() => expect(getListedNames(container)).toEqual(['トマト', 'にんじん']));
    });

    it('在庫を取得できなかったら、エラーを表示する', async () => {
        vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 500 })));
        renderApp();

        expect(await screen.findByText('在庫の取得に失敗しました: 500')).toBeInTheDocument();
    });
});
