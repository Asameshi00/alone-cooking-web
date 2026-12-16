import { useCallback, useEffect, useState } from "react";
import { DEFAULT_INGREDIENT_ICON, IngredientResolveResult, IngredientResolveResultRaw } from "../types/ingredient";

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL ?? "http://localhost:8000/api/v1";

/** 入力が止まってからアイコンを問い合わせるまでの待ち時間（ミリ秒） */
const PREVIEW_DEBOUNCE_MS = 300;

/**
 * 食材名の表記ゆれをバックエンドで解決し、対応表のキーとアイコンを取得する
 * 通信に失敗した場合はキーなし・デフォルトアイコンとして扱う
 */
export const resolveIngredient = async (name: string, signal?: AbortSignal): Promise<IngredientResolveResult> => {
  const trimmedName = name.trim();
  try {
    const response = await fetch(
      `${API_BASE_URL}/ingredients/resolve?name=${encodeURIComponent(trimmedName)}`,
      { signal },
    );
    if (!response.ok) {
      throw new Error(`バックエンドAPIリクエストに失敗しました: ${response.status}`);
    }
    const data: IngredientResolveResultRaw = await response.json();
    return { name: data.name, key: data.key, icon: data.icon };
  } catch (err) {
    // 入力が変わって中断した場合は呼び出し元で破棄させる
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
    return { name: trimmedName, key: null, icon: DEFAULT_INGREDIENT_ICON };
  }
};

/** 入力中の食材名に対応するアイコンを、入力が止まってから取得するフック（空欄なら空文字） */
export const useIngredientIconPreview = (name: string): string => {
  const [icon, setIcon] = useState<string>("");

  const updateIcon = useCallback(async (target: string, signal: AbortSignal) => {
    try {
      const result = await resolveIngredient(target, signal);
      setIcon(result.icon);
    } catch {
      // 中断された古い問い合わせの結果は捨てる
    }
  }, []);

  useEffect(() => {
    const target = name.trim();
    if (!target) {
      setIcon("");
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => updateIcon(target, controller.signal), PREVIEW_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [name, updateIcon]);

  return icon;
};
