import React from "react";
import { YoutubeVideo } from "../types/recipe";

// 動画プレーヤーのpropsの型定義
interface VideoPlayerProps {
    video: YoutubeVideo;
    isPlaying: boolean;
    onPlay: () => void;
}

// サムネイルを表示し、押されたらYouTubeの埋め込みプレーヤーに切り替える
// （最初から全件分のプレーヤーを読み込むと重いため、再生する動画だけ読み込む）
const VideoPlayer: React.FC<VideoPlayerProps> = ({ video, isPlaying, onPlay }) => {
    if (isPlaying) {
        return (
            <iframe
                src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.videoId)}?autoplay=1&playsinline=1`}
                title={video.title}
                allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                // リファラーを送らないと、YouTube側で再生を拒否される
                referrerPolicy="strict-origin-when-cross-origin"
                // YouTubeの埋め込みプレーヤーは高さ200px以上が必要
                className="mt-2 aspect-video min-h-[200px] w-full rounded"
            />
        );
    }

    return (
        <button
            type="button"
            onClick={onPlay}
            aria-label={`${video.title}を再生`}
            className="group relative mt-2 block h-36 w-full overflow-hidden rounded bg-gray-800 focus:outline-none focus:ring-2 focus:ring-amber-400"
        >
            {video.thumbnailUrl && (
                <img src={video.thumbnailUrl} alt="" className="h-full w-full object-cover" />
            )}
            <span className="absolute inset-0 flex items-center justify-center">
                <span
                    aria-hidden="true"
                    className="flex h-12 w-12 items-center justify-center rounded-full bg-black/70 pl-1 text-xl text-white group-hover:bg-red-600"
                >
                    ▶
                </span>
            </span>
        </button>
    );
};

export default VideoPlayer;
