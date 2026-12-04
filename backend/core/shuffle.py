import random

# A stronger random source (it uses the computer's own randomness)
_rng = random.SystemRandom()


def strong_shuffle(cards):
    """Shuffle a list of cards the way a dealer does.
    1. Cut the deck at a random place, several times.
    2. Riffle the two halves together at random, several times.
    3. Shuffle once more with the strong random source.
    Returns a new list."""
    cards = list(cards)
    n = len(cards)
    if n < 2:
        return cards
    for _ in range(8):
        cut = _rng.randrange(1, n)
        cards = cards[cut:] + cards[:cut]          # cut the deck
        half = n // 2
        left, right = cards[:half], cards[half:]   # split into two halves
        mixed = []
        while left or right:                       # riffle them together at random
            if right and (not left or _rng.random() < 0.5):
                mixed.append(right.pop(0))
            else:
                mixed.append(left.pop(0))
        cards = mixed
    _rng.shuffle(cards)
    return cards