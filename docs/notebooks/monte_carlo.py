"""ЛЗ 6. Монте-Карло. Оқытушы қатары, seed 42, 10 000 жүгіру.

Нөл апталар қалдырылған. Перцентиль — сұрыпталған тізімнің сызықтық орны.
Бастау 2026-10-12. Бэклог 42 элемент.
"""

from datetime import date, timedelta

HISTORY = [4, 6, 0, 7, 5, 2, 6, 9, 4, 5, 0, 6, 7, 4, 5, 1, 6, 5, 9, 3, 4, 6, 5, 8, 2, 5]
BACKLOG = 42
RUNS = 10_000
SEED = 42
START = date(2026, 10, 12)


def rng(seed: int):
    # numpy Generator-ге жақын емес. Өз LCG, нәтиже осы файлда қайталанады.
    state = seed & 0xFFFFFFFF

    def next_int(limit: int) -> int:
        nonlocal state
        state = (1664525 * state + 1013904223) & 0xFFFFFFFF
        return state % limit

    return next_int


def simulate() -> list[int]:
    pick = rng(SEED)
    weeks = []
    for _ in range(RUNS):
        done = 0
        week = 0
        while done < BACKLOG:
            done += HISTORY[pick(len(HISTORY))]
            week += 1
        weeks.append(week)
    return weeks


def percentile(values: list[int], p: float) -> float:
    ordered = sorted(values)
    if not ordered:
        return 0
    rank = (len(ordered) - 1) * p / 100
    low = int(rank)
    high = min(low + 1, len(ordered) - 1)
    weight = rank - low
    return ordered[low] * (1 - weight) + ordered[high] * weight


def main() -> None:
    weeks = simulate()
    mean = sum(HISTORY) / len(HISTORY)
    print(f"n={len(HISTORY)} mean={mean:.2f} zeros={HISTORY.count(0)} seed={SEED} runs={RUNS}")
    for p in (50, 70, 85, 95):
        value = percentile(weeks, p)
        day = START + timedelta(weeks=round(value))
        print(f"P{p}: {value:.2f} weeks -> {day.isoformat()}")


if __name__ == "__main__":
    main()
