import { useCallback, useState } from "react";
import { API_BASE_URL } from "../constants/api";
import { AddIngredientsResult, InventoryItem, InventoryItemRaw } from "../types/inventory";

// 在庫の状態管理を行うカスタムフックの型定義
interface UseInventoryReturn {
    items: InventoryItem[];
    loading: boolean;
    error: string | null;
    fetchInventory: (userId: number) => Promise<void>;
    addIngredients: (names: string[], userId: number) => Promise<AddIngredientsResult>;
    removeItem: (id: number) => Promise<void>;
}

// バックエンドAPIのレスポンスをInventoryItem型に変換する
const mapRawToInventoryItem = (raw: InventoryItemRaw): InventoryItem => ({
    id: raw.id,
    name: raw.ingredient_name,
    icon: raw.icon,
});

const toErrorMessage = (err: unknown): string =>
    err instanceof Error ? err.message : "不明なエラーが発生しました";

// 食材を1つ在庫に登録する（登録済みの食材なら、バックエンドは既存の在庫を返す）
const postIngredient = async (name: string, userId: number): Promise<InventoryItem> => {
    const response = await fetch(`${API_BASE_URL}/inventory`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, ingredient_name: name }),
    });
    if (!response.ok) {
        throw new Error(`在庫の登録に失敗しました: ${response.status}`);
    }
    const data: InventoryItemRaw = await response.json();
    return mapRawToInventoryItem(data);
};

// 在庫（バックエンドに保存した食材）の状態管理を行うカスタムフック
export const useInventory = (): UseInventoryReturn => {
    const [items, setItems] = useState<InventoryItem[]>([]);
    // 最初の取得が終わるまでは「在庫が空」と区別できるよう、読み込み中から始める
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    // 在庫を取得する
    const fetchInventory = useCallback(async (userId: number) => {
        try {
            const response = await fetch(`${API_BASE_URL}/inventory?user_id=${userId}`);
            if (!response.ok) {
                throw new Error(`在庫の取得に失敗しました: ${response.status}`);
            }
            const data: InventoryItemRaw[] = await response.json();
            const fetched = data.map(mapRawToInventoryItem);
            // 取得を待つ間に追加された食材を消さないよう、取得結果にないものは後ろに残す
            setItems((prev) => [
                ...fetched,
                ...prev.filter((item) => !fetched.some(({ id }) => id === item.id)),
            ]);
            setError(null);
        } catch (err) {
            setError(toErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    // 食材をまとめて在庫に追加する（追加済みの食材は飛ばす）
    const addIngredients = useCallback(async (names: string[], userId: number) => {
        const duplicateNames: string[] = [];
        const failedNames: string[] = [];

        // 在庫は登録順に並ぶため、入力した順になるように1つずつ登録する
        for (const name of names) {
            if (items.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
                duplicateNames.push(name);
                continue;
            }
            try {
                const added = await postIngredient(name, userId);
                setItems((prev) => (prev.some(({ id }) => id === added.id) ? prev : [...prev, added]));
            } catch {
                failedNames.push(name);
            }
        }
        return { duplicateNames, failedNames };
    }, [items]);

    // 在庫から食材を削除する
    const removeItem = useCallback(async (id: number) => {
        setError(null);
        try {
            const response = await fetch(`${API_BASE_URL}/inventory/${id}`, { method: "DELETE" });
            // 404（既に削除済み）も成功扱いにする
            if (!response.ok && response.status !== 404) {
                throw new Error(`在庫の削除に失敗しました: ${response.status}`);
            }
            setItems((prev) => prev.filter((item) => item.id !== id));
        } catch (err) {
            setError(toErrorMessage(err));
        }
    }, []);

    return { items, loading, error, fetchInventory, addIngredients, removeItem };
};

export default useInventory;
