FRONTEND_DIR = cooking-web-frontend
BACKEND_DIR = cooking-web-backend

# Windows / Mac の両方で同じレシピ（sh の構文）を動かすための設定
# Windows では PowerShell / cmd から実行するとレシピが cmd.exe で実行され、
# `if [ ... ]` や `rm -rf` が動かない。どこから実行しても Git for Windows の sh で実行させる
# （bin/sh.exe は Git の Unix コマンドを PATH に入れてから sh を起動するラッパー）
# Git を標準以外の場所に入れている場合は `make GIT_ROOT=C:/path/to/Git <target>` で上書きできる
ifeq ($(OS),Windows_NT)
  GIT_ROOT ?= $(patsubst %/mingw64/libexec/git-core,%,$(shell git --exec-path))
  ifeq ($(wildcard $(subst $() ,\ ,$(GIT_ROOT))/bin/sh.exe),)
    $(error Git for Windows の sh.exe が見つかりません。Git をインストールするか、make GIT_ROOT=C:/path/to/Git で場所を指定してください)
  endif
  SHELL := $(GIT_ROOT)/bin/sh.exe
  .SHELLFLAGS := -c
endif

# 日本語のメッセージは echo ではなく $(info ...) で表示する
# Windows 版の make は echo などに渡す文字列をシステムの文字コード（CP932）で扱うため、
# UTF-8 の日本語を echo に渡すと文字化けする。$(info ...) は make 自身が出力するので化けない
define HELP_TEXT
使用可能なコマンド
  run              : フロントとバックエンドを個別に起動方法表示
  run-frontend     : フロントエンドを起動
  run-backend      : バックエンドを起動
  build            : フロントエンドをビルド
  test-frontend    : フロントエンドのテストを実行
  test-backend     : バックエンドのテストを実行
  lint             : フロントとバックエンドのlintを実行
  lint-frontend    : フロントエンドのリント
  lint-backend     : バックエンドのリント
  install          : フロント/バックエンドの依存関係をインストール
  install-frontend : フロントエンド依存をインストール
  install-backend  : バックエンド依存をインストール(uv sync)
  clean-frontend   : フロントの依存関係をクリーンアップ
  clean-backend    : バックエンドのキャッシュをクリーンアップ
  list             : フロントエンド依存を表示
  check-old        : フロントの古い依存を表示
  check-unused     : フロントの未使用依存を表示
  update           : フロント依存を更新
  audit            : フロント依存を監査
endef

.PHONY: help
help:
	$(info $(HELP_TEXT))
	@:

.PHONY: run
run:
	$(info 別ターミナルで以下を実行してください:)
	@echo "  make run-frontend"
	@echo "  make run-backend"

.PHONY: run-frontend
run-frontend:
	$(info === フロントエンドを起動 ===)
	cd $(FRONTEND_DIR) && npm start

.PHONY: run-backend
run-backend:
	$(info === バックエンドを起動 ===)
	cd $(BACKEND_DIR) && uv run uvicorn app.main:app --reload --port 8000

.PHONY: build
build:
	$(info === フロントエンドのビルド ===)
	cd $(FRONTEND_DIR) && npm run build
	@echo "Build complete."

.PHONY: test-frontend
test-frontend:
	$(info === フロントエンドのテスト ===)
	cd $(FRONTEND_DIR) && npm test
	@echo "Test complete."

.PHONY: test-backend
test-backend:
	$(info === バックエンドのテスト ===)
	cd $(BACKEND_DIR) && uv sync && uv run pytest

.PHONY: install
install: install-frontend install-backend
	@echo "Install complete."

.PHONY: install-frontend
install-frontend:
	$(info === フロントエンド依存のインストール ===)
	@if [ "$(filter-out $@ install,$(MAKECMDGOALS))" != "" ]; then \
		echo "Installing packages: $(filter-out $@ install,$(MAKECMDGOALS))"; \
		cd $(FRONTEND_DIR) && npm install $(filter-out $@ install,$(MAKECMDGOALS)); \
	else \
		echo "Installing all frontend dependencies"; \
		cd $(FRONTEND_DIR) && npm install; \
	fi

.PHONY: install-backend
install-backend:
	$(info === バックエンド依存のインストール ===)
	cd $(BACKEND_DIR) && uv sync

.PHONY: uninstall
uninstall:
	$(info === フロントエンド依存のアンインストール ===)
	$(if $(filter-out $@,$(MAKECMDGOALS)),,$(info Package名を指定してください: make uninstall <package>))
	@if [ "$(filter-out $@,$(MAKECMDGOALS))" != "" ]; then \
		echo "Uninstalling packages: $(filter-out $@,$(MAKECMDGOALS))"; \
		cd $(FRONTEND_DIR) && npm uninstall $(filter-out $@,$(MAKECMDGOALS)); \
	fi

.PHONY: clean-frontend
clean-frontend:
	$(info === フロントエンド依存をクリーンアップ ===)
	cd $(FRONTEND_DIR) && npm prune && npm cache clean --force
	@echo "Clean complete."

.PHONY: clean-backend
clean-backend:
	$(info === バックエンド依存をクリーンアップ ===)
	cd $(BACKEND_DIR) && uv clean
	cd $(BACKEND_DIR) && rm -rf __pycache__
	cd $(BACKEND_DIR) && rm -rf app/__pycache__
	cd $(BACKEND_DIR) && rm -rf app/models/__pycache__
	cd $(BACKEND_DIR) && rm -rf app/schemas/__pycache__
	cd $(BACKEND_DIR) && rm -rf app/services/__pycache__
	cd $(BACKEND_DIR) && rm -rf app/core/__pycache__
	cd $(BACKEND_DIR) && rm -rf app/db/__pycache__
	cd $(BACKEND_DIR) && rm -rf app/api/__pycache__
	cd $(BACKEND_DIR) && rm -rf app/main.pyc
	@echo "Clean complete."

# $(info ...) はコマンド実行前にまとめて表示されるため、見出しが途中に入る lint は個別ターゲットに分ける
.PHONY: lint
lint: lint-frontend lint-backend

.PHONY: lint-frontend
lint-frontend:
	$(info === フロントエンド lint ===)
	cd $(FRONTEND_DIR) && npm run lint
	@echo "Lint complete."

.PHONY: lint-backend
lint-backend:
	$(info === バックエンド lint ===)
	cd $(BACKEND_DIR) && uv run ruff check app
	@echo "Lint complete."

.PHONY: check-old
check-old:
	$(info === フロントエンドの古い依存 ===)
	cd $(FRONTEND_DIR) && npm outdated

.PHONY: check-unused
check-unused:
	$(info === フロントエンドの未使用依存 ===)
	cd $(FRONTEND_DIR) && npx depcheck

.PHONY: audit
audit:
	$(info === フロントエンド依存の監査 ===)
	cd $(FRONTEND_DIR) && npm audit

.PHONY: update
update:
	$(info === フロントエンド依存の更新 ===)
	cd $(FRONTEND_DIR) && npm update

# 引数をそのまま渡すための設定
%:
	@:
