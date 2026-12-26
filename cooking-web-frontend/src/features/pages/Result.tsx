/**
 * まな板の食材で検索したレシピ・動画の一覧を表示する画面
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { IngredientSearchResult } from '../../types/recipe';
import { useFavorites } from '../../hooks/useFavorites';
import { useWatchHistory } from '../../hooks/useWatchHistory';
import { DEMO_USER_ID } from '../../constants/user';
import FavoriteButton from '../../components/FavoriteButton';
import VideoPlayer from '../../components/VideoPlayer';

interface ResultLocationState {
    results?: IngredientSearchResult[];
}

const Result: React.FC = () => {
    const location = useLocation();
    const results = (location.state as ResultLocationState | null)?.results ?? [];

    const { favorites, fetchFavorites } = useFavorites();
    // この画面で登録/解除した結果（キー → お気に入りかどうか）。取得済みの一覧に上書きして表示する
    const [toggledKeys, setToggledKeys] = useState<Map<string, boolean>>(new Map());

    const { isWatched, isFrequentlyWatched, recordWatch } = useWatchHistory();
    const [showsFrequentOnly, setShowsFrequentOnly] = useState<boolean>(false);
    // 再生中の動画のキー。同じ動画が複数の食材に出ることがあるため、食材名と組み合わせる
    const [playingKey, setPlayingKey] = useState<string | null>(null);

    // お気に入りを取得
    useEffect(() => {
        fetchFavorites(DEMO_USER_ID);
    }, [fetchFavorites]);

    // 取得したお気に入りと、この画面での登録/解除からキー集合を組み立てる
    // （effect の中で setState すると描画が二度走るため、state を同期させずに毎回導出する）
    const favoriteKeys = useMemo(() => {
        const keys = new Set(favorites.map((f) => `${f.kind}:${f.itemId}`));
        toggledKeys.forEach((nowFavorite, key) => {
            if (nowFavorite) keys.add(key); else keys.delete(key);
        });
        return keys;
    }, [favorites, toggledKeys]);

    // 一覧のキー集合をその場で更新する（APIへの登録/解除はFavoriteButton側で完結している）
    const toggleKey = (key: string, nowFavorite: boolean) => {
        setToggledKeys((prev) => new Map(prev).set(key, nowFavorite));
    };

    // 絞り込み中は「よく見る」の動画だけを残す（ラベルのないレシピと、残る動画がない食材は表示しない）
    const visibleResults = showsFrequentOnly
        ? results
            .map((result) => ({
                ...result,
                rakutenRecipes: [],
                youtubeVideos: result.youtubeVideos.filter((video) => isFrequentlyWatched(video.videoId)),
            }))
            .filter((result) => result.youtubeVideos.length > 0)
        : results;

    // サイト内で動画を再生する（再生中の動画は1本だけで、別の動画を再生すると切り替わる）
    const playVideo = (key: string, videoId: string) => {
        setPlayingKey(key);
        recordWatch(videoId);
    };

    if (results.length === 0) {
        return (
            <div className="container mx-auto p-4 max-w-2xl">
                <p className="text-sm text-gray-600">検索結果がありません。</p>
                <Link to="/" className="mt-2 inline-block text-blue-600 underline">
                    まな板に戻る
                </Link>
            </div>
        );
    }

    return (
        <div className="container mx-auto p-4 max-w-2xl">
            <div className="bg-white shadow-md rounded-lg p-6">
                <h1 className="text-2xl font-bold text-center mb-4">検索結果</h1>
                <Link to="/" className="mb-4 inline-block text-blue-600 underline">
                    まな板に戻る
                </Link>
                <Link to="/favorites" className="mb-4 ml-4 inline-block text-blue-600 underline">
                    お気に入りを見る
                </Link>

                <label className="mb-4 flex w-fit cursor-pointer items-center gap-2 text-sm text-gray-700">
                    <input
                        type="checkbox"
                        checked={showsFrequentOnly}
                        onChange={(e) => setShowsFrequentOnly(e.target.checked)}
                    />
                    「よく見る」動画だけ表示
                </label>

                {visibleResults.length === 0 && (
                    <p className="text-sm text-gray-500">「よく見る」動画はこの検索結果にありません。</p>
                )}

                {visibleResults.map((result) => (
                    <section key={result.ingredient} className="mb-6">
                        <h2 className="text-lg font-semibold mb-2">{result.ingredient}</h2>

                        {result.rakutenRecipes.length > 0 && (
                            <div className="mb-3">
                                <h3 className="text-sm font-semibold text-gray-600 mb-2">レシピ</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {result.rakutenRecipes.map((recipe) => (
                                        <div key={recipe.recipeId} className="rounded-md border bg-gray-50 p-3">
                                            <div className="flex items-start justify-between gap-2">
                                                <h4 className="font-semibold">{recipe.title}</h4>
                                                <FavoriteButton
                                                    item={{
                                                        kind: "recipe",
                                                        item_id: recipe.recipeId,
                                                        title: recipe.title,
                                                        description: recipe.description,
                                                        url: recipe.url,
                                                        image_url: recipe.imageUrl,
                                                    }}
                                                    userId={DEMO_USER_ID}
                                                    isFavorite={favoriteKeys.has(`recipe:${recipe.recipeId}`)}
                                                    onChange={(nowFavorite) => toggleKey(`recipe:${recipe.recipeId}`, nowFavorite)}
                                                />
                                            </div>
                                            <p className="text-sm text-gray-600">{recipe.description}</p>
                                            {recipe.imageUrl && (
                                                <img
                                                    src={recipe.imageUrl}
                                                    alt={recipe.title}
                                                    className="mt-2 h-36 w-full object-cover rounded"
                                                />
                                            )}
                                            <a
                                                href={recipe.url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="mt-2 inline-block text-blue-600 underline"
                                            >
                                                レシピを見る
                                            </a>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {result.youtubeVideos.length > 0 && (
                            <div>
                                <h3 className="text-sm font-semibold text-gray-600 mb-2">動画</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {result.youtubeVideos.map((video) => {
                                        const playerKey = `${result.ingredient}:${video.videoId}`;
                                        const isPlaying = playingKey === playerKey;

                                        return (
                                            <div
                                                key={video.videoId}
                                                className={`rounded-md border p-3 ${isWatched(video.videoId) ? "border-gray-400 bg-gray-300" : "bg-gray-50"} ${isPlaying ? "sm:col-span-2" : ""}`}
                                            >
                                                {isWatched(video.videoId) && <span className="sr-only">視聴済み</span>}
                                                {isFrequentlyWatched(video.videoId) && (
                                                    <span className="mb-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                                                        よく見る
                                                    </span>
                                                )}
                                                <div className="flex items-start justify-between gap-2">
                                                    <h4 className="font-semibold">{video.title}</h4>
                                                    <FavoriteButton
                                                        item={{
                                                            kind: "video",
                                                            item_id: video.videoId,
                                                            title: video.title,
                                                            description: video.description,
                                                            url: video.url,
                                                            image_url: video.thumbnailUrl,
                                                        }}
                                                        userId={DEMO_USER_ID}
                                                        isFavorite={favoriteKeys.has(`video:${video.videoId}`)}
                                                        onChange={(nowFavorite) => toggleKey(`video:${video.videoId}`, nowFavorite)}
                                                    />
                                                </div>
                                                <p className="text-sm text-gray-600 line-clamp-2">{video.description}</p>
                                                <VideoPlayer
                                                    video={video}
                                                    isPlaying={isPlaying}
                                                    onPlay={() => playVideo(playerKey, video.videoId)}
                                                />
                                                <a
                                                    href={video.url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    onClick={() => recordWatch(video.videoId)}
                                                    onAuxClick={(e) => {
                                                        // 中クリックで開いた場合も数える（右クリックは開かないので除く）
                                                        if (e.button === 1) recordWatch(video.videoId);
                                                    }}
                                                    className={`mt-2 inline-block underline ${isWatched(video.videoId) ? "text-blue-800" : "text-blue-600"}`}
                                                >
                                                    YouTubeで見る
                                                </a>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {result.rakutenRecipes.length === 0 && result.youtubeVideos.length === 0 && (
                            <p className="text-sm text-gray-500">該当するレシピ・動画は見つかりませんでした。</p>
                        )}
                    </section>
                ))}
            </div>
        </div>
    );
};

export default Result;
