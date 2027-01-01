# !/usr/bin/env python
# -*- coding: utf-8 -*-

import asyncio
from functools import partial

import httpx
import pytest

from app.core.config import Settings
from app.services.board_service import BoardService
from app.services.rakuten_service import RakutenRecipeService

CATEGORY_LIST = {
  "result": {
    "large": [{"categoryId": "12", "categoryName": "トマト"}],
    "medium": [],
    "small": [],
  }
}
CATEGORY_RANKING = {"result": [{"recipeId": 1, "recipeTitle": "トマトのサラダ", "recipeUrl": "https://example.com/1"}]}
YOUTUBE_SEARCH = {"items": [{"id": {"videoId": "abc"}, "snippet": {"title": "トマトの動画"}}]}


# 外部APIの代わりに固定のレスポンスを返し、呼び出したURLのパスを記録する
@pytest.fixture
def requested_paths(monkeypatch: pytest.MonkeyPatch) -> list[str]:
  paths: list[str] = []

  def handle(request: httpx.Request) -> httpx.Response:
    paths.append(request.url.path)
    if "CategoryList" in request.url.path:
      return httpx.Response(200, json=CATEGORY_LIST)
    if "CategoryRanking" in request.url.path:
      return httpx.Response(200, json=CATEGORY_RANKING)
    return httpx.Response(200, json=YOUTUBE_SEARCH)

  monkeypatch.setattr(httpx, "AsyncClient", partial(httpx.AsyncClient, transport=httpx.MockTransport(handle)))
  # 他のテストで取得したカテゴリ一覧が残らないようにする
  monkeypatch.setattr(RakutenRecipeService, "_category_df", None)
  return paths


# .env を読まずに、環境変数の値だけを変えた設定でサービスを作る
def create_board_service(monkeypatch: pytest.MonkeyPatch, flag: str | None) -> BoardService:
  if flag is None:
    monkeypatch.delenv("RAKUTEN_USING_FLAG", raising=False)
  else:
    monkeypatch.setenv("RAKUTEN_USING_FLAG", flag)
  settings = Settings(_env_file=None, rakuten_app_id="test", rakuten_affiliate_id="test", youtube_api_key="test")
  service = BoardService()
  service._rakuten_service.settings = settings
  service._youtube_service.settings = settings
  return service


def test_フラグがfalseなら楽天APIを呼ばずに動画だけを返す(monkeypatch: pytest.MonkeyPatch, requested_paths: list[str]):
  service = create_board_service(monkeypatch, "false")
  [result] = asyncio.run(service.search_recipes_from_board(["トマト"], limit=5))
  assert result.rakuten_recipes == []
  assert [video.video_id for video in result.youtube_videos] == ["abc"]
  assert requested_paths == ["/youtube/v3/search"]


@pytest.mark.parametrize("flag", ["true", None])
def test_フラグがtrueか未設定なら楽天APIを呼んでレシピを返す(
  monkeypatch: pytest.MonkeyPatch, requested_paths: list[str], flag: str | None
):
  service = create_board_service(monkeypatch, flag)
  [result] = asyncio.run(service.search_recipes_from_board(["トマト"], limit=5))
  assert [recipe.title for recipe in result.rakuten_recipes] == ["トマトのサラダ"]
  assert sum("/Recipe/" in path for path in requested_paths) == 2
