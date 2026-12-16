# !/usr/bin/env python
# -*- coding: utf-8 -*-


from pydantic import BaseModel

# 食材名の解決結果（表記ゆれを寄せた対応表のキーと表示用アイコン）レスポンス
class IngredientResolveResponse(BaseModel):
    name: str
    key: str | None
    icon: str
