import { InventoryItemRaw } from '../types/inventory';

const icons: Record<string, string> = { にんじん: '🥕', たまねぎ: '🧅', トマト: '🍅' };
const findIcon = (name: string) => icons[name] ?? '🍽️';

const json = (body: unknown) => new Response(JSON.stringify(body));

/**
 * 在庫APIと食材名の解決APIの代わりをする fetch を作る（登録した在庫はメモリに保持する）
 * failingNames に入れた食材は、登録に失敗させる
 */
export const createFakeInventoryApi = (initialNames: string[] = [], failingNames: string[] = []) => {
    let nextId = 1;
    const createRow = (name: string): InventoryItemRaw => ({
        id: nextId++,
        user_id: 1,
        ingredient_name: name,
        icon: findIcon(name),
        quantity: 1,
        unit: '個',
        created_at: '2026-01-01T00:00:00',
    });
    let rows = initialNames.map(createRow);

    return vi.fn(async (input: string, init?: RequestInit) => {
        const url = new URL(input);
        if (url.pathname.endsWith('/ingredients/resolve')) {
            const name = url.searchParams.get('name') ?? '';
            return json({ name, key: name, icon: findIcon(name) });
        }
        if (init?.method === 'POST') {
            const { ingredient_name: name } = JSON.parse(String(init.body));
            if (failingNames.includes(name)) return new Response(null, { status: 500 });
            const row = createRow(name);
            rows = [...rows, row];
            return json(row);
        }
        if (init?.method === 'DELETE') {
            const id = Number(url.pathname.split('/').at(-1));
            rows = rows.filter((row) => row.id !== id);
            return new Response(null, { status: 204 });
        }
        return json(rows);
    });
};

/** 食材一覧に並んでいる食材名を、表示順に取得する */
export const getListedNames = (container: HTMLElement) =>
    [...container.querySelectorAll('[draggable="true"]')].map((card) => card.children[1].textContent);
