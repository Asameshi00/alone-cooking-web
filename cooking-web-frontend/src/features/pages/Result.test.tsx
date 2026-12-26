import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { IngredientSearchResult } from '../../types/recipe';
import Result from './Result';

const STORAGE_KEY = 'alone-cook:video-watch-counts';

const createVideo = (videoId: string, title: string) => ({
    videoId,
    title,
    description: '',
    url: `https://www.youtube.com/watch?v=${videoId}`,
    thumbnailUrl: null,
});

const results: IngredientSearchResult[] = [
    {
        ingredient: 'にんじん',
        rakutenRecipes: [
            { recipeId: 'r1', title: 'にんじんサラダ', description: '', url: 'https://example.com/r1', imageUrl: null, materials: [] },
        ],
        youtubeVideos: [createVideo('v1', 'にんじんしりしり'), createVideo('v2', 'きんぴら')],
    },
    {
        ingredient: 'たまねぎ',
        rakutenRecipes: [],
        youtubeVideos: [createVideo('v3', 'オニオンスープ')],
    },
];

const renderResult = () =>
    render(
        <MemoryRouter initialEntries={[{ pathname: '/result', state: { results } }]}>
            <Result />
        </MemoryRouter>,
    );

const videoLink = (index: number) => screen.getAllByRole('link', { name: '動画を見る' })[index];
const filterCheckbox = () => screen.getByRole('checkbox', { name: '「よく見る」動画だけ表示' });

describe('Result', () => {
    beforeEach(() => {
        localStorage.clear();
        vi.stubGlobal('fetch', vi.fn(async () => new Response('[]')));
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('開いた動画だけを視聴済みにし、画面を開き直しても残る', async () => {
        const { unmount } = renderResult();
        expect(screen.queryByText('視聴済み')).not.toBeInTheDocument();

        await userEvent.click(videoLink(0));
        expect(screen.getAllByText('視聴済み')).toHaveLength(1);
        expect(screen.getByText('視聴済み').parentElement).toHaveTextContent('にんじんしりしり');
        expect(screen.getByText('視聴済み').parentElement).toHaveClass('bg-gray-300');

        unmount();
        renderResult();
        expect(screen.getAllByText('視聴済み')).toHaveLength(1);
    });

    it('3回見た動画に「よく見る」ラベルをつける', async () => {
        renderResult();

        await userEvent.click(videoLink(0));
        await userEvent.click(videoLink(0));
        expect(screen.queryByText('よく見る')).not.toBeInTheDocument();

        await userEvent.click(videoLink(0));
        expect(screen.getByText('よく見る').parentElement).toHaveTextContent('にんじんしりしり');
    });

    it('中クリックは視聴に数え、右クリックは数えない', () => {
        renderResult();

        fireEvent(videoLink(0), new MouseEvent('auxclick', { bubbles: true, button: 2 }));
        expect(screen.queryByText('視聴済み')).not.toBeInTheDocument();

        fireEvent(videoLink(0), new MouseEvent('auxclick', { bubbles: true, button: 1 }));
        expect(screen.getByText('視聴済み')).toBeInTheDocument();
    });

    it('「よく見る」の動画だけに絞り込み、解除すると元に戻る', async () => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ v1: 3, v3: 2 }));
        renderResult();

        await userEvent.click(filterCheckbox());
        expect(screen.getByText('にんじんしりしり')).toBeInTheDocument();
        expect(screen.queryByText('きんぴら')).not.toBeInTheDocument();
        expect(screen.queryByText('にんじんサラダ')).not.toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'たまねぎ' })).not.toBeInTheDocument();

        await userEvent.click(filterCheckbox());
        expect(screen.getByText('きんぴら')).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'たまねぎ' })).toBeInTheDocument();
    });

    it('「よく見る」の動画がないときは、その旨を表示する', async () => {
        renderResult();

        await userEvent.click(filterCheckbox());
        expect(screen.getByText('「よく見る」動画はこの検索結果にありません。')).toBeInTheDocument();
    });

    it('保存データが壊れていても表示でき、記録し直せる', async () => {
        localStorage.setItem(STORAGE_KEY, '{broken');
        renderResult();

        await userEvent.click(videoLink(0));
        expect(screen.getByText('視聴済み')).toBeInTheDocument();
        expect(localStorage.getItem(STORAGE_KEY)).toBe('{"v1":1}');
    });
});
