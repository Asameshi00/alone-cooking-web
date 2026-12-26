import React, { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import IngredientForm from "./components/IngredientForm";
import IngredientList from "./components/InventoryList";
import CuttingBoard from "./components/CuttingBoard";
import { Ingredient } from "./types/ingredient";
import Searcher from "./components/Searcher";

const App: React.FC = () => {
    const [ingredients, setIngredients] = useState<Ingredient[]>([]);
    const [boardIngredients, setBoardIngredients] = useState<Ingredient[]>([]);

    // 食材をまとめて追加する（追加済みの食材は飛ばす）
    // 戻り値: 追加済みだったために飛ばした食材名
    const addIngredients = useCallback((newIngredients: Ingredient[]): string[] => {
        const isIncluded = (list: Ingredient[], name: string) =>
            list.some((ingredient) => ingredient.name.toLowerCase() === name.toLowerCase());

        setIngredients((prevIngredients) => [
            ...prevIngredients,
            ...newIngredients.filter(({ name }) => !isIncluded(prevIngredients, name)),
        ]);
        return newIngredients.filter(({ name }) => isIncluded(ingredients, name)).map(({ name }) => name);
    }, [ingredients]);

    // filterメソッドを使用して、指定された食材を除外した新しい配列を作成
    const removeIngredient = useCallback((ingredientName: string) => {
        setIngredients((prevIngredients) => prevIngredients.filter((ingredient) => ingredient.name !== ingredientName));
    }, []);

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
                <IngredientForm addIngredients={addIngredients} />
                <IngredientList ingredients={ingredients} removeIngredient={removeIngredient} />
            </div>
        </div>
    );
};

export default App;
