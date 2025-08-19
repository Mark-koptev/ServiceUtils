from typing import Any, Dict, Optional
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.sql import text
from database.connections import CONNECTIONS
from core.logger import logger
from core.decorators import exception_handler
from config import settings
import asyncio


class DatabaseFactory:
    def __init__(self, connections: Dict[str, str] = CONNECTIONS):
        self._engines: Dict[str, Any] = {}
        self._session_makers: Dict[str, async_sessionmaker[AsyncSession]] = {}
        self.connections = connections

        for name, connection_string in connections.items():
            self.add_engine(name, connection_string=connection_string)

    def add_engine(self, name: str, connection_string: str):
        """Добавить подключение к MySQL"""
        if name in self._engines:
            raise ValueError(f"Connection '{name}' already exists")

        self.connections[name] = connection_string
        self._create_engine_and_session(name, connection_string)

    def _create_engine_and_session(self, name: str, connection_string: str):
        """Создать движок и сессию для конкретного подключения"""
        engine = create_async_engine(
            connection_string,
            pool_pre_ping=True,
            pool_recycle=3600,
            echo=settings.DB_DEBUG,
        )
        self._engines[name] = engine
        self._session_makers[name] = async_sessionmaker(
            bind=engine, expire_on_commit=False
        )

    def get_session_maker(self, db_name: str) -> async_sessionmaker[AsyncSession]:
        """Возвращает фабрику сессий для указанной БД"""
        session_maker = self._session_makers.get(db_name)
        if not session_maker:
            raise ValueError(f"Connection '{db_name}' not found")
        return session_maker

    async def _execute_query(
        self, session: AsyncSession, query: str, params: Dict[str, Any] = {}
    ):
        """Выполняет запрос в переданной сессии"""
        try:
            query = text(query)
            return await session.execute(query, params)
        except Exception as e:
            logger.error(f"Ошибка выполнения запроса: {query}\n{e}")
            raise

    async def close_all(self):
        """Закрывает все пулы соединений"""
        await asyncio.gather(*[engine.dispose() for engine in self._engines.values()])

    @exception_handler
    async def get_one(
        self, session: AsyncSession, query: str, params: Dict[str, Any] = {}
    ) -> Optional[Dict]:
        result = await self._execute_query(session, query, params)
        row = result.fetchone()
        return dict(row._mapping) if row else None

    @exception_handler
    async def get_many(
        self, session: AsyncSession, query: str, params: Dict[str, Any] = {}
    ) -> list[dict]:
        result = await self._execute_query(session, query, params)
        rows = result.fetchall()
        return [dict(row._mapping) for row in rows]
