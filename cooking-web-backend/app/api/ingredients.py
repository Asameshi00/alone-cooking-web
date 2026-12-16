# !/usr/bin/env python
# -*- coding: utf-8 -*-


from fastapi import APIRouter, Query

from app.schemas.ingredient import IngredientResolveResponse
from app.services.ingredient_category_map import find_ingredient_icon, resolve_ingredient_key

router = APIRouter(prefix="/ingredients", tags=["ingredients"])


# 食材名の表記ゆれを対応表のキーに寄せ、表示用アイコンとあわせて返すエンドポイント
@router.get("/resolve", response_model=IngredientResolveResponse)
async def resolve_ingredient(
    name: str = Query(..., min_length=1, max_length=50),
) -> IngredientResolveResponse:
    return IngredientResolveResponse(
        name=name.strip(),
        key=resolve_ingredient_key(name),
        icon=find_ingredient_icon(name),
    )
