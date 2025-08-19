from enum import Enum
from database.connections import CONNECTIONS
from functools import lru_cache


@lru_cache
def get_lpu_db_names() -> dict[str, str]:
    """
    Возвращает словарь с именами баз данных ЛПУ,
    исключает базу данных 'main'
    """
    db_dict = {k: k for k in CONNECTIONS.keys() if k != "main"}
    db_dict_sorted = dict(sorted(db_dict.items(), key=lambda item: item[0]))

    return db_dict_sorted


LpuDbNames = Enum("LpuDbNames", get_lpu_db_names())