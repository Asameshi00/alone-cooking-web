import { Ingredient } from "./ingredient";

/** 在庫に登録済みの食材 **/
export type InventoryItem = Ingredient & {
    id: number;
};

/** 在庫APIレスポンスの生データ（バックエンドのsnake_case） **/
export type InventoryItemRaw = {
    id: number;
    user_id: number;
    ingredient_name: string;
    icon: string;
    quantity: number;
    unit: string;
    created_at: string;
};

/** 食材をまとめて追加した結果 **/
export type AddIngredientsResult = {
    /** 追加済みだったために飛ばした食材名 */
    duplicateNames: string[];
    /** 通信エラーなどで追加できなかった食材名 */
    failedNames: string[];
};
