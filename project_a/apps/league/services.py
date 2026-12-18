"""Business logic of the league. Views, admin and commands call these functions."""


def round_robin[T](teams: list[T]) -> list[list[tuple[T, T]]]:
    """Fixtures where every team meets every other team exactly once.

    Circle method: the first team stays in place and the others rotate one step
    each round. With an odd number of teams a ``None`` "bye" is added, and whoever
    is paired with it rests that round.
    Returns a list of rounds; each round is a list of (home, away) pairs.
    """
    slots: list[T | None] = list(teams)
    if len(slots) % 2:
        slots.append(None)
    n = len(slots)
    rounds: list[list[tuple[T, T]]] = []
    for round_index in range(n - 1):
        pairs = []
        for i in range(n // 2):
            home, away = slots[i], slots[n - 1 - i]
            if home is None or away is None:
                continue
            # Swap sides in alternate rounds so nobody always plays at home.
            pairs.append((away, home) if round_index % 2 else (home, away))
        rounds.append(pairs)
        slots = [slots[0], slots[-1], *slots[1:-1]]
    return rounds
