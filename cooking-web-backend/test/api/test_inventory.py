# !/usr/bin/env python
# -*- coding: utf-8 -*-

import asyncio
from collections.abc import AsyncGenerator, Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.pool import NullPool

from app.api.deps import db_session_dep
from app.db.base import Base
from app.main import app


# テストごとに空のDBを用意し、開発用のDBには触れないようにする
@pytest.fixture
def client(tmp_path: Path) -> Iterator[TestClient]:
  engine = create_async_engine(f"sqlite+aiosqlite:///{tmp_path / 'test.db'}", poolclass=NullPool)

  async def create_tables() -> None:
    async with engine.begin() as conn:
      await conn.run_sync(Base.metadata.create_all)

  async def override_session() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSession(engine, expire_on_commit=False) as session:
      yield session

  asyncio.run(create_tables())
  app.dependency_overrides[db_session_dep] = override_session
  # lifespan（DB初期化）を走らせないよう with を使わずにクライアントを作る
  yield TestClient(app)
  app.dependency_overrides.pop(db_session_dep)


def add(client: TestClient, name: str, user_id: int = 1) -> dict:
  response = client.post("/api/v1/inventory", json={"user_id": user_id, "ingredient_name": name})
  assert response.status_code == 200
  return response.json()


def list_names(client: TestClient, user_id: int = 1) -> list[str]:
  response = client.get("/api/v1/inventory", params={"user_id": user_id})
  assert response.status_code == 200
  return [item["ingredient_name"] for item in response.json()]


def test_追加した食材をアイコン付きで登録順に返す(client: TestClient):
  assert add(client, "トマト")["icon"] == "🍅"
  add(client, "新たまねぎ")
  response = client.get("/api/v1/inventory", params={"user_id": 1})
  assert [(item["ingredient_name"], item["icon"]) for item in response.json()] == [("トマト", "🍅"), ("新たまねぎ", "🧅")]


def test_登録済みの食材を追加しても増えずに既存の在庫を返す(client: TestClient):
  first = add(client, "Tomato")
  assert add(client, "tomato") == first
  assert list_names(client) == ["Tomato"]


def test_ほかのユーザーの在庫とは区別する(client: TestClient):
  add(client, "トマト", user_id=1)
  add(client, "トマト", user_id=2)
  assert list_names(client, user_id=1) == ["トマト"]
  assert list_names(client, user_id=2) == ["トマト"]


def test_削除した食材は一覧から消え二度目は404(client: TestClient):
  item = add(client, "トマト")
  assert client.delete(f"/api/v1/inventory/{item['id']}").status_code == 204
  assert list_names(client) == []
  assert client.delete(f"/api/v1/inventory/{item['id']}").status_code == 404
