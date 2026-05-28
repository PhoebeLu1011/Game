WEEKDAY_MAP = {
    0: "Sunday",
    1: "Monday",
    2: "Tuesday",
    3: "Wednesday",
    4: "Thursday",
    5: "Friday",
    6: "Saturday",
}


def is_valid_weekday(day):
    return isinstance(day, int) and day in WEEKDAY_MAP


def are_valid_weekdays(days):
    if not isinstance(days, list):
        return False

    for day in days:
        if not is_valid_weekday(day):
            return False

    return True


def get_weekday_name(day):
    return WEEKDAY_MAP.get(day)