/**
 * テキストバーで食材を追加するコンポーネント
 */

import React, { useState, useCallback } from 'react';
import { resolveIngredient, useIngredientIconPreview } from '../hooks/useIngredientResolve';
import { Ingredient } from '../types/ingredient';

/** 食材追加のプロパティ **/
interface IngredientFormProps {
    /** 食材をまとめて追加し、追加済みだったために飛ばした食材名を返す */
    addIngredients: (ingredients: Ingredient[]) => string[];
}

/** 入力をスペース（全角を含む）で区切って食材名の一覧にする。同じ食材が2回以上あれば1つにまとめる **/
const parseIngredientNames = (input: string): string[] => {
    const names = input.split(/\s+/).filter((name) => name !== '');
    return names.filter((name, index) =>
        names.findIndex((other) => other.toLowerCase() === name.toLowerCase()) === index);
};

const IngredientForm: React.FC<IngredientFormProps> = ({ addIngredients }) => {
    const [ingredientName, setIngredientName] = useState<string>('');
    const [errorMessage, setErrorMessage] = useState<string>('');
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    // 入力中（複数あるときは最後）の食材名に対応するアイコン（表記ゆれの解決はバックエンドで行う）
    const previewIcon = useIngredientIconPreview(parseIngredientNames(ingredientName).at(-1) ?? '');

    const handleNameChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        setIngredientName(event.target.value);
        // 入力時にエラーメッセージをクリア
        setErrorMessage('');
    }, []);

    const handleSubmit = useCallback(async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const names = parseIngredientNames(ingredientName);
        if (names.length === 0 || isSubmitting) {
            return;
        }

        setIsSubmitting(true);
        try {
            // プレビューの問い合わせ待ちに関係なく、追加する食材名でアイコンを確定させる
            const newIngredients = await Promise.all(names.map(async (name) => {
                const { icon } = await resolveIngredient(name);
                return { name, icon };
            }));
            const duplicateNames = addIngredients(newIngredients);
            if (duplicateNames.length < names.length) {
                // 1つでも追加できたらフォームをクリア
                setIngredientName('');
            }
            // 重複した食材があればエラーメッセージで伝える
            setErrorMessage(duplicateNames.length > 0
                ? `${duplicateNames.map((name) => `「${name}」`).join('')}は既に追加されています`
                : '');
        } finally {
            setIsSubmitting(false);
        }
    }, [ingredientName, isSubmitting, addIngredients]);


    return (
        <div>
            <p className="mb-1 text-xs text-gray-500">スペースで区切ると、まとめて追加できます</p>
            <form onSubmit={handleSubmit} className="flex gap-3 mb-4">
                <div className="flex items-center gap-2">
                    {/* 入力中の食材名に対応するアイコンをプレビュー表示する */}
                    <span className="text-2xl w-8 text-center" aria-hidden="true">
                        {previewIcon}
                    </span>
                    <input
                        type="text"
                        value={ingredientName}
                        onChange={handleNameChange}
                        placeholder="食材を追加"
                        className="flex-grow px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>

                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                >
                    追加
                </button>
            </form>
            {errorMessage && (
                <p className="text-red-500 text-sm mt-2">{errorMessage}</p>
            )}
        </div>
    );
};

export default IngredientForm;
