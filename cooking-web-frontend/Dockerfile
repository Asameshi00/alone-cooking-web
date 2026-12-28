# イメージ指定（Vite 8 / Vitest 5 は Node 22.12 以上が必要）
FROM node:24-bookworm-slim
# ワークディレクトリ指定
WORKDIR /app
# package.jsonとpackage-lock.jsonをコピー
COPY package.json package-lock.json ./
# npm ci
RUN npm ci
# .をコピー
COPY . .
# ポートを指定
EXPOSE 3000
# Vite の開発サーバーを起動（コンテナの外からアクセスできるよう 0.0.0.0 で待ち受ける）
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
