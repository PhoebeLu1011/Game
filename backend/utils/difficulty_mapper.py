# 建議放在 backend/utils/difficulty_mapper.py
def get_memory_card_config(level):
    if level <= 3:
        return {"rows": 4, "cols": 3, "time_limit": 60, "diff": 1}
    elif level <= 6:
        return {"rows": 4, "cols": 4, "time_limit": 50, "diff": 2}
    elif level <= 9:
        return {"rows": 5, "cols": 4, "time_limit": 40, "diff": 3}
    elif level <= 12:
        return {"rows": 5, "cols": 5, "time_limit": 30, "diff": 4, "has_trap": True}
    else:
        return {"rows": 6, "cols": 5, "time_limit": 20, "diff": 5, "has_trap": True}