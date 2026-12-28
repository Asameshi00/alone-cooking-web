# cooking-web-frontend

一人暮らし向け自炊レシピ検索サイト「Alone Cook」のフロントエンドです。React + TypeScript + Vite で構成しています。

## コマンド

| コマンド | 内容 |
|---|---|
| `npm run dev`（`npm start` も同じ） | 開発サーバーを起動（http://localhost:3000） |
| `npm run build` | 型チェックのあと本番用にビルド（出力先は `dist/`） |
| `npm run preview` | ビルド結果をローカルで確認（http://localhost:3000） |
| `npm test` | Vitest でテストを実行（ターミナルでは変更を監視して再実行） |
| `npm test -- run Searcher` | ファイル名に `Searcher` を含むテストだけを 1 回実行 |
| `npm run typecheck` | TypeScript の型チェック |
| `npm run lint` | ESLint |

## 環境変数

`.env.example` を `.env` にコピーして設定します。Vite では `VITE_` で始まる変数だけがブラウザ側に渡ります。

| 変数 | 既定値 | 内容 |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8000/api/v1` | バックエンド API のベース URL |
