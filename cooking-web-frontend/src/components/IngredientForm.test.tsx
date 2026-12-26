import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { createFakeInventoryApi, getListedNames } from '../testUtils/fakeInventoryApi';

const input = () => screen.getByPlaceholderText('食材を追加');

const listedNames = () => getListedNames(document.body);

const submit = async (text: string) => {
    await userEvent.clear(input());
    await userEvent.type(input(), text);
    await userEvent.click(screen.getByRole('button', { name: '追加' }));
    await waitFor(() => expect(screen.getByRole('button', { name: '追加' })).toBeEnabled());
};

// 食材の追加結果は App の状態に依存するため、App ごと描画して確認する
describe('IngredientForm', () => {
    const renderApp = async (failingNames: string[] = []) => {
        vi.stubGlobal('fetch', createFakeInventoryApi([], failingNames));
        render(
            <MemoryRouter>
                <App />
            </MemoryRouter>,
        );
        await screen.findByText('まだ在庫に食材が追加されていません。');
    };

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('1つだけ入力した場合は、その食材を追加する', async () => {
        await renderApp();
        await submit('にんじん');
        expect(listedNames()).toEqual(['にんじん']);
        expect(input()).toHaveValue('');
    });

    it('半角・全角スペース区切りの食材を、それぞれのアイコンでまとめて追加する', async () => {
        await renderApp();
        await submit(' にんじん たまねぎ　 トマト ');
        expect(listedNames()).toEqual(['にんじん', 'たまねぎ', 'トマト']);
        expect(screen.getByText('🥕')).toBeInTheDocument();
        expect(screen.getByText('🧅')).toBeInTheDocument();
        expect(input()).toHaveValue('');
    });

    it('同じ食材を2回入力しても、1つだけ追加する', async () => {
        await renderApp();
        await submit('Tomato tomato');
        expect(listedNames()).toEqual(['Tomato']);
        expect(screen.queryByText(/既に追加されています/)).not.toBeInTheDocument();
    });

    it('追加済みの食材が混ざっていたら、残りだけを追加して追加済みの食材名を伝える', async () => {
        await renderApp();
        await submit('にんじん');
        await submit('にんじん たまねぎ');
        expect(listedNames()).toEqual(['にんじん', 'たまねぎ']);
        expect(screen.getByText('「にんじん」は既に追加されています')).toBeInTheDocument();
        expect(input()).toHaveValue('');
    });

    it('すべて追加済みなら、入力を残してメッセージを表示する', async () => {
        await renderApp();
        await submit('にんじん たまねぎ');
        await submit('たまねぎ にんじん');
        expect(listedNames()).toEqual(['にんじん', 'たまねぎ']);
        expect(screen.getByText('「たまねぎ」「にんじん」は既に追加されています')).toBeInTheDocument();
        expect(input()).toHaveValue('たまねぎ にんじん');
    });

    it('追加に失敗した食材だけを入力欄に残し、メッセージで伝える', async () => {
        await renderApp(['たまねぎ']);
        await submit('にんじん たまねぎ トマト');
        expect(listedNames()).toEqual(['にんじん', 'トマト']);
        expect(screen.getByText('「たまねぎ」を追加できませんでした')).toBeInTheDocument();
        expect(input()).toHaveValue('たまねぎ');
    });

    it('スペースだけの入力では何も追加しない', async () => {
        await renderApp();
        await submit(' 　');
        expect(listedNames()).toEqual([]);
        expect(fetch).not.toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ method: 'POST' }));
    });

    it('入力中は最後の食材のアイコンを表示する', async () => {
        await renderApp();
        await userEvent.type(input(), 'にんじん たまねぎ');
        expect(await screen.findByText('🧅')).toBeInTheDocument();
        expect(screen.queryByText('🥕')).not.toBeInTheDocument();
    });
});
