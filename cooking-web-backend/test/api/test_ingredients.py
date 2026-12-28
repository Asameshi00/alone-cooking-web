# !/usr/bin/env python
# -*- coding: utf-8 -*-

from fastapi.testclient import TestClient

from app.main import app
from app.services.ingredient_category_map import DEFAULT_INGREDIENT_ICON

# lifespan（DB初期化）を走らせないよう with を使わずにクライアントを作る
client = TestClient(app)


def test_表記ゆれを寄せたキーとアイコンを返す():
  response = client.get("/api/v1/ingredients/resolve", params={"name": "新たまねぎ"})
  assert response.status_code == 200
  assert response.json() == {"name": "新たまねぎ", "key": "玉ねぎ", "icon": "🧅"}


def test_対応表にない食材はキーなしでデフォルトアイコン():
  response = client.get("/api/v1/ingredients/resolve", params={"name": "ドラゴンフルーツ"})
  assert response.status_code == 200
  assert response.json() == {"name": "ドラゴンフルーツ", "key": None, "icon": DEFAULT_INGREDIENT_ICON}


def test_食材名が空なら422():
  response = client.get("/api/v1/ingredients/resolve", params={"name": ""})
  assert response.status_code == 422
