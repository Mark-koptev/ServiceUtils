import httpx
from fastapi import APIRouter, HTTPException
from core.logger import logger
from config import settings

router = APIRouter()

headers = {
    "User-Agent": "MyKittenApp/1.0",
    "Accept": "application/json",
    "x-api-key": settings.CAT_API_KEY
}


@router.get("/kitten-of-the-day")
async def get_kitten_of_the_day():
    """
    Получает URL случайного изображения котика с TheCatAPI
    """

    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(settings.CAT_API_URL, headers=headers)
            response.raise_for_status()

            data = response.json()

            if data and isinstance(data, list) and data[0].get("url"):
                return {"url": data[0]["url"]}
            else:
                raise HTTPException(
                    status_code=500, detail="Неверный формат ответа от TheCatAPI"
                )

        except httpx.RequestError as exc:
            logger.error(f"Произошла ошибка при запросе {exc.request.url!r}.")
            raise HTTPException(status_code=503, detail="TheCatAPI недоступно")
        except httpx.HTTPStatusError as exc:
            logger.error(
                f"Ошибка ответа {exc.response.status_code} во время запроса {exc.request.url!r}."
            )
            raise HTTPException(status_code=502, detail="Получена ошибка от TheCatAPI")
