import { useCallback, useState } from "react";
import { FREQUENT_WATCH_THRESHOLD } from "../constants/watch";

const STORAGE_KEY = "alone-cook:video-watch-counts";

// 動画ID → 視聴回数
type WatchCounts = Map<string, number>;

// 視聴履歴の状態管理を行うカスタムフックの型定義
interface UseWatchHistoryReturn {
    isWatched: (videoId: string) => boolean;
    isFrequentlyWatched: (videoId: string) => boolean;
    recordWatch: (videoId: string) => void;
}

// 保存済みの視聴回数を読み込む。読み込めない場合や壊れている場合は null を返す
const loadWatchCounts = (): WatchCounts | null => {
    try {
        const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
        if (typeof parsed !== "object" || parsed === null) return null;

        const counts: WatchCounts = new Map();
        Object.entries(parsed).forEach(([videoId, count]: [string, unknown]) => {
            if (typeof count === "number") counts.set(videoId, count);
        });
        return counts;
    } catch {
        return null;
    }
};

const saveWatchCounts = (counts: WatchCounts) => {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(counts)));
    } catch {
        // 保存できない環境（ストレージの無効化など）でも、画面を開いている間の表示は続ける
    }
};

// 動画の視聴回数をブラウザ（localStorage）に記録するカスタムフック
export const useWatchHistory = (): UseWatchHistoryReturn => {
    const [watchCounts, setWatchCounts] = useState<WatchCounts>(() => loadWatchCounts() ?? new Map());

    const recordWatch = useCallback((videoId: string) => {
        // 別のタブで記録された分を消さないように、保存済みの値を読み直してから加算する
        const next: WatchCounts = new Map(loadWatchCounts() ?? watchCounts);
        next.set(videoId, (next.get(videoId) ?? 0) + 1);
        saveWatchCounts(next);
        setWatchCounts(next);
    }, [watchCounts]);

    const isWatched = (videoId: string) => (watchCounts.get(videoId) ?? 0) > 0;
    const isFrequentlyWatched = (videoId: string) =>
        (watchCounts.get(videoId) ?? 0) >= FREQUENT_WATCH_THRESHOLD;

    return { isWatched, isFrequentlyWatched, recordWatch };
};

export default useWatchHistory;
