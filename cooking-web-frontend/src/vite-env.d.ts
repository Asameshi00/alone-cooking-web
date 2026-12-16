/// <reference types="vite/client" />

/** フロントエンドで使う環境変数（Vite では VITE_ で始まるものだけがブラウザ側に渡る） */
interface ImportMetaEnv {
    /** バックエンド API のベース URL（未設定なら http://localhost:8000/api/v1） */
    readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
