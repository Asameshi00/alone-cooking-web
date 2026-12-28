import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import IngredientForm from "./components/IngredientForm";
import IngredientList from "./components/InventoryList";
import CuttingBoard from "./components/CuttingBoard";
import { Ingredient } from "./types/ingredient";
import Searcher from "./components/Searcher";
import { DEMO_USER_ID } from "./constants/user";
import { useInventory } from "./hooks/useInventory";

const App: React.FC = () => {
    const { items, loading, error, fetchInventory, addIngredients, removeItem } = useInventory();
    const [boardIngredients, setBoardIngredients] = useState<Ingredient[]>([]);

    // 保存済みの在庫を取得
    useEffect(() => {
        fetchInventory(DEMO_USER_ID);
    }, [fetchInventory]);

    const handleAddIngredients = useCallback(
        (names: string[]) => addIngredients(names, DEMO_USER_ID),
        [addIngredients],
    );

    // まな板に食材を追加する（重複時は追加しない）
    const addToBoard = useCallback((ingredient: Ingredient) => {
        setBoardIngredients((prevBoardIngredients) => {
            const isDuplicate = prevBoardIngredients.some(
                (boardIngredient) => boardIngredient.name.toLowerCase() === ingredient.name.toLowerCase());
            if (isDuplicate) {
                return prevBoardIngredients;
            }
            return [...prevBoardIngredients, ingredient];
        });
    }, []);

    // まな板から食材を取り除く
    const removeFromBoard = useCallback((ingredientName: string) => {
        setBoardIngredients((prevBoardIngredients) =>
            prevBoardIngredients.filter((ingredient) => ingredient.name !== ingredientName));
    }, []);

    return (
        <div className="container mx-auto p-4 max-w-2xl">
            <div className="bg-white shadow-md rounded-lg p-6">
                <h1 className="text-2xl font-bold text-center mb-4">Alone Cook</h1>
                <p className="mb-4 text-center text-sm text-gray-600">
                    一人暮らし向け自炊レシピ検索サイト
                </p>
                <Link to="/favorites" className="mb-4 inline-block text-blue-600 underline">
                    お気に入りを見る
                </Link>
                <CuttingBoard
                    boardIngredients={boardIngredients}
                    addToBoard={addToBoard}
                    removeFromBoard={removeFromBoard}
                />
                <Searcher ingredients={boardIngredients} />
                <IngredientForm addIngredients={handleAddIngredients} />
                {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
                {loading
                    ? <p className="text-sm text-gray-600">読み込み中...</p>
                    : <IngredientList items={items} removeItem={removeItem} />}
            </div>
        </div>
    );
};

export default App;
