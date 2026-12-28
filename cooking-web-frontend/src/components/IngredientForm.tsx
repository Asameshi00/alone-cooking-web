/**
 * テキストバーで食材を追加するコンポーネント
 */

import React, { useState, useCallback } from 'react';
import { useIngredientIconPreview } from '../hooks/useIngredientResolve';
import { AddIngredientsResult } from '../types/inventory';

/** 食材追加のプロパティ **/
interface IngredientFormProps {
    /** 食材をまとめて追加し、追加しなかった食材名を返す */
    addIngredients: (names: string[]) => Promise<AddIngredientsResult>;
}

/** 入力をスペース（全角を含む）で区切って食材名の一覧にする。同じ食材が2回以上あれば1つにまとめる **/
const parseIngredientNames = (input: string): string[] => {
    const names = input.split(/\s+/).filter((name) => name !== '');
    return names.filter((name, index) =>
        names.findIndex((other) => other.toLowerCase() === name.toLowerCase()) === index);
};

const quoteNames = (names: string[]): string => names.map((name) => `「${name}」`).join('');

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
            const { duplicateNames, failedNames } = await addIngredients(names);
            if (failedNames.length > 0) {
                // 追加できなかった食材だけを残し、そのまま再送できるようにする
                setIngredientName(failedNames.join(' '));
            } else if (duplicateNames.length < names.length) {
                // 1つでも追加できたらフォームをクリア
                setIngredientName('');
            }
            // 追加しなかった食材があればエラーメッセージで伝える
            setErrorMessage([
                duplicateNames.length > 0 && `${quoteNames(duplicateNames)}は既に追加されています`,
                failedNames.length > 0 && `${quoteNames(failedNames)}を追加できませんでした`,
            ].filter(Boolean).join('。'));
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
