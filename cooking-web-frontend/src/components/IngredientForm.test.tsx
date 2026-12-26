import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';

const icons: Record<string, string> = { にんじん: '🥕', たまねぎ: '🧅', トマト: '🍅' };

const input = () => screen.getByPlaceholderText('食材を追加');

// 食材一覧に並んでいる食材名を、表示順に取得する
const listedNames = () =>
    screen.queryAllByRole('button', { name: '削除' }).map((button) => button.previousElementSibling?.textContent);

const submit = async (text: string) => {
    await userEvent.clear(input());
    await userEvent.type(input(), text);
    await userEvent.click(screen.getByRole('button', { name: '追加' }));
    await waitFor(() => expect(screen.getByRole('button', { name: '追加' })).toBeEnabled());
};

// 食材の追加結果は App の状態に依存するため、App ごと描画して確認する
describe('IngredientForm', () => {
    beforeEach(() => {
        vi.stubGlobal('fetch', vi.fn(async (url: string) => {
            const name = new URL(url).searchParams.get('name') ?? '';
            return new Response(JSON.stringify({ name, key: name, icon: icons[name] ?? '🍽️' }));
        }));
        render(
            <MemoryRouter>
                <App />
            </MemoryRouter>,
        );
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('1つだけ入力した場合は、その食材を追加する', async () => {
        await submit('にんじん');
        expect(listedNames()).toEqual(['にんじん']);
        expect(input()).toHaveValue('');
    });

    it('半角・全角スペース区切りの食材を、それぞれのアイコンでまとめて追加する', async () => {
        await submit(' にんじん たまねぎ　 トマト ');
        expect(listedNames()).toEqual(['にんじん', 'たまねぎ', 'トマト']);
        expect(screen.getByText('🥕')).toBeInTheDocument();
        expect(screen.getByText('🧅')).toBeInTheDocument();
        expect(input()).toHaveValue('');
    });

    it('同じ食材を2回入力しても、1つだけ追加する', async () => {
        await submit('Tomato tomato');
        expect(listedNames()).toEqual(['Tomato']);
        expect(screen.queryByText(/既に追加されています/)).not.toBeInTheDocument();
    });

    it('追加済みの食材が混ざっていたら、残りだけを追加して追加済みの食材名を伝える', async () => {
        await submit('にんじん');
        await submit('にんじん たまねぎ');
        expect(listedNames()).toEqual(['にんじん', 'たまねぎ']);
        expect(screen.getByText('「にんじん」は既に追加されています')).toBeInTheDocument();
        expect(input()).toHaveValue('');
    });

    it('すべて追加済みなら、入力を残してメッセージを表示する', async () => {
        await submit('にんじん たまねぎ');
        await submit('たまねぎ にんじん');
        expect(listedNames()).toEqual(['にんじん', 'たまねぎ']);
        expect(screen.getByText('「たまねぎ」「にんじん」は既に追加されています')).toBeInTheDocument();
        expect(input()).toHaveValue('たまねぎ にんじん');
    });

    it('スペースだけの入力では何も追加しない', async () => {
        await submit(' 　');
        expect(listedNames()).toEqual([]);
        expect(fetch).not.toHaveBeenCalled();
    });

    it('入力中は最後の食材のアイコンを表示する', async () => {
        await userEvent.type(input(), 'にんじん たまねぎ');
        expect(await screen.findByText('🧅')).toBeInTheDocument();
        expect(screen.queryByText('🥕')).not.toBeInTheDocument();
    });
});
