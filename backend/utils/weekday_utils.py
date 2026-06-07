def are_valid_weekdays(repeat_days):
    if not isinstance(repeat_days, list):
        return False
    if len(repeat_days) == 0:
        return False
    return all(isinstance(day, int) and 0 <= day <= 6 for day in repeat_days)
