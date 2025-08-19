import httpx
from fastapi import HTTPException
from typing import Any, Dict, Optional
from config import settings
from core.logger import logger
import json


class ProxyService:
    def __init__(self, base_url: str = settings.GO_PROXY_URL):
        self.base_url = base_url

    async def make_request(
        self,
        server_id: str,
        service_name: str,
        path: str,
        method: str = "POST",
        json_payload: Optional[Dict[str, Any]] = None,
        params: Optional[Dict[str, Any]] = None,
    ) -> Any:
        """
        Универсальный метод для выполнения запросов к Go-прокси
        """
        clean_path = path.lstrip("/")
        url = f"{self.base_url}/api/{server_id}/{service_name}/{clean_path}"

        logger.info(f"Отправка прокси-запроса: {method} {url}")
        if params:
            logger.debug(f"Query-параметры: {params}")
        if json_payload:
            logger.debug(f"Тело JSON: {json_payload}")

        async with httpx.AsyncClient(timeout=30.0) as client:
            try:
                response = await client.request(
                    method, url, json=json_payload, params=params
                )
                response.raise_for_status()
                
                if not response.content:
                    logger.warning(f"Прокси-сервис вернул пустой ответ со статусом {response.status_code} для URL: {url}")
                    raise HTTPException(
                        status_code=502,
                        detail="Целевой сервис вернул пустой ответ."
                    )
                
                try:
                    return response.json()
                except json.JSONDecodeError:
                    logger.error(f"Не удалось декодировать JSON от прокси-сервиса. Статус: {response.status_code}, URL: {url}, Тело ответа: {response.text[:500]}")
                    raise HTTPException(
                        status_code=502,
                        detail=f"Целевой сервис вернул невалидный JSON. Тело ответа: {response.text[:500]}"
                    )

            except httpx.HTTPStatusError as e:
                error_body = e.response.text
                logger.error(
                    f"Ошибка от прокси-сервиса: статус {e.response.status_code}, URL: {url}, тело: {error_body}"
                )
                raise HTTPException(
                    status_code=e.response.status_code,
                    detail=f"Ошибка от прокси: {error_body}",
                )
            except httpx.RequestError as e:
                logger.error(f"Ошибка соединения с прокси-сервисом: {e}")
                raise HTTPException(
                    status_code=503,
                    detail=f"Не удалось подключиться к прокси-сервису: {url}",
                )
    


proxy_service = ProxyService()