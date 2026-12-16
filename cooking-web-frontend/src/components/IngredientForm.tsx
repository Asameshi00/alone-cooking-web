/**
 * テキストバーで食材を追加するコンポーネント
 */

import React, { useState, useCallback } from 'react';
import { resolveIngredient, useIngredientIconPreview } from '../hooks/useIngredientResolve';

/** 食材追加のプロパティ **/
interface IngredientFormProps {
    addIngredient: (ingredient: string, icon: string) => boolean;
}

const IngredientForm: React.FC<IngredientFormProps> = ({ addIngredient }) => {
    const [ingredientName, setIngredientName] = useState<string>('');
    const [errorMessage, setErrorMessage] = useState<string>('');
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    // 入力中の食材名に対応するアイコン（表記ゆれの解決はバックエンドで行う）
    const previewIcon = useIngredientIconPreview(ingredientName);

    const handleNameChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        setIngredientName(event.target.value);
        // 入力時にエラーメッセージをクリア
        setErrorMessage('');
    }, []);

    const handleSubmit = useCallback(async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const name = ingredientName.trim();
        if (!name || isSubmitting) {
            return;
        }

        setIsSubmitting(true);
        try {
            // プレビューの問い合わせ待ちに関係なく、追加する食材名でアイコンを確定させる
            const { icon } = await resolveIngredient(name);
            const isAdded = addIngredient(name, icon);
            if (isAdded) {
                // 追加成功時はフォームをクリア
                setIngredientName('');
                setErrorMessage('');
            } else {
                // 重複時はエラーメッセージを表示
                setErrorMessage('この食材は既に追加されています');
            }
        } finally {
            setIsSubmitting(false);
        }
    }, [ingredientName, isSubmitting, addIngredient]);


    return (
        <div>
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
