/** 対応表に該当しない食材のアイコン（バックエンドに繋がらないときの代替表示にも使う） */
const DEFAULT_INGREDIENT_ICON = '🍽️';

/** 食材の型定義 **/
interface Ingredient {
    name: string;
    /** 表示用アイコン（絵文字）。追加時にバックエンドで解決した値 */
    icon: string;
}

/** 食材名の解決結果（バックエンドの生レスポンス） **/
interface IngredientResolveResultRaw {
    name: string;
    key: string | null;
    icon: string;
}

/** 食材名の解決結果 **/
interface IngredientResolveResult {
    name: string;
    /** 表記ゆれを寄せた対応表のキー（該当なしは null） */
    key: string | null;
    icon: string;
}

/** Webサイトの状態管理 **/
interface State {
    ingredients: Ingredient[];
    searchQuery: string;
    searchResults: Ingredient[];
}

/** アクションの型定義 **/
type Action =
    | { type: 'ADD_INGREDIENT'; payload: string }
    | { type: 'REMOVE_INGREDIENT'; payload: string }
    | { type: 'SET_SEARCH_QUERY'; payload: string }
    | { type: 'SEARCH_RECIPES' };

export { DEFAULT_INGREDIENT_ICON };
export type { Ingredient, IngredientResolveResult, IngredientResolveResultRaw, State, Action };