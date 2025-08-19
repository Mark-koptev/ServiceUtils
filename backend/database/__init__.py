from .base import DatabaseFactory
from .connections import CONNECTIONS

db = DatabaseFactory(CONNECTIONS)
__all__ = ["database"]
