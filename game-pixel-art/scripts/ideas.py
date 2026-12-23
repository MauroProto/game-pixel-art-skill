"""Draw varied game briefs. Reuse a history file to avoid recent choices."""
import argparse
import json
import random
import unicodedata
from pathlib import Path

# Each optional tag after a slash requires explicit opt-in.
# Leave out choices that would recreate an included example. Users can still request them with --fix.
OPTIONS = {
    "genre": [
        "racing", "precision platformer", "squad strategy", "single-room puzzle", "stealth",
        "one-on-one fighting", "time management", "invented sport", "turn-based grid tactics",
        "hold a position", "structural engineering", "short randomized rooms", "arena shooter",
        "vehicle delivery", "rhythm", "job simulator", "endless chase", "pinball physics",
        "card-driven board game", "shifting maze", "production line", "planned heist",
        "simultaneous dual control", "words or signals", "map exploration/quiet", "gardening/quiet",
    ],
    "setting": [
        "busy covered market", "rooftops with washing lines", "elevated highway", "restaurant kitchen",
        "packed stadium", "marble quarry", "backstage at a theater", "1970s office",
        "construction site", "main post office", "wheat field", "greenhouse", "cardboard city",
        "salt flats", "fairground", "repair shop", "subway", "twenty-story library", "giant tabletop board",
        "space station", "schoolyard", "print shop", "neighborhood field", "museum after closing",
        "poorly built castle", "open-pit mine", "TV studio", "aircraft cargo hold", "parade square",
        "mountain hotel", "hedge maze", "harbor/water", "island/water", "lake/water",
        "moonlit forest/night", "sleeping town/night",
    ],
    "hero": [
        "bicycle courier", "crane operator", "three firefighters", "retired boxer", "moving van",
        "chef with six burners", "jewel thief", "referee", "clumsy magician",
        "five-piece band", "tired clown", "wrecking ball", "hand moving pieces", "overhead observer",
        "taxi", "two sisters who refuse to speak", "nearsighted guard", "bulldozer", "goalkeeper",
        "skydiver", "cleaning robot", "pit crew", "rusty knight", "skater", "dog/animal",
        "flock/animal", "lone creature/animal",
    ],
    "verb": [
        "drift", "stack", "cut", "push", "dodge", "disguise", "smuggle", "throw", "bounce",
        "bridge", "sabotage", "sort", "dribble", "imitate", "carry", "demolish", "dig", "climb",
        "swing", "wire", "repair under pressure", "intercept", "swap places", "rewind", "rotate the level",
        "set traps", "dispatch", "tow", "balance", "mix", "direct traffic", "paint territory",
        "negotiate turns", "catch", "dismantle", "ignite/glow", "collect lights/glow", "guide souls/glow",
        "stroll/quiet",
    ],
    "pressure": [
        "ticking clock", "competing rivals", "dwindling supply", "shrinking space", "pursuit",
        "impatient crowd", "one life", "judges", "weather changes the rules every minute", "unpaid debt",
        "opponent learns repeated moves", "cargo slows you down", "mistakes permanently change the level",
        "two simultaneous tasks",
    ],
    "camera": [
        "side tracking (0, .15)", "single-screen side (0, .12)", "tracking isometric (.62, .66)",
        "fixed diorama (.78, .62)", "tilted overhead (.2, 1)", "near vertical (0, 1.35)",
        "vertical climb (0, .15)", "low stage view (0, .35)",
    ],
    "mood": [
        "noon", "day", "neutral", "autumn", "pastel", "ink", "interior", "sand", "dawn", "snow",
        "space", "toxic", "sunset", "ash", "custom pairing of two unusual colors", "night/night",
        "aurora/night", "neon/night", "storm/night", "forest/night",
    ],
}


def normalize(word):
    text = unicodedata.normalize("NFKD", word.strip().casefold())
    return "".join(char for char in text if not unicodedata.combining(char))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--avoid", default="", help="comma-separated words to exclude")
    parser.add_argument("--allow", default="", help="opt into water, night, quiet, animal or glow")
    parser.add_argument("--fix", action="append", default=[], metavar="FIELD=VALUE",
                        help="lock a field, repeat as needed. Fields include " + ", ".join(OPTIONS))
    parser.add_argument("--count", type=int, default=3)
    parser.add_argument("--seed", type=int)
    parser.add_argument("--history", type=Path, default=Path(".ideas.json"))
    args = parser.parse_args()
    if args.count < 1:
        parser.error("--count must be positive")
    rng = random.Random(args.seed)
    allowed = set(map(normalize, args.allow.split(","))) | {""}
    blocked = [normalize(term) for term in args.avoid.split(",") if term.strip()]
    fixed = {}
    for pair in args.fix:
        key, _, value = pair.partition("=")
        if key not in OPTIONS or not value.strip():
            parser.error("Expected FIELD=VALUE for " + ", ".join(OPTIONS))
        fixed[key] = value.strip()
    try:
        history = json.loads(args.history.read_text("utf8"))
    except FileNotFoundError:
        history = {}
    except (ValueError, OSError) as error:
        parser.error(str(error))
    if not isinstance(history, dict) or not all(isinstance(v, list) for v in history.values()):
        parser.error("Expected a JSON object of choice lists in the history file.")
    cards = [{} for _ in range(args.count)]
    for field, choices in OPTIONS.items():
        pool = []
        for item in choices:
            choice, _, tag = item.partition("/")
            if tag in allowed and not any(term in normalize(choice) for term in blocked):
                pool.append(choice)
        if not pool and field not in fixed:
            parser.error(f"No choices left for {field}. Narrow --avoid or set --fix {field}=VALUE.")
        seen = history.setdefault(field, [])
        for card in cards:
            if field in fixed:
                card[field] = fixed[field]
                continue
            fresh = [item for item in pool if item not in seen]
            if not fresh:
                seen.clear()
                used = {other.get(field) for other in cards}
                fresh = [item for item in pool if item not in used] or pool
            card[field] = rng.choice(fresh)
            seen.append(card[field])
    args.history.write_text(json.dumps(history, ensure_ascii=False, indent=2), encoding="utf8")
    for i, card in enumerate(cards, 1):
        print(f"CONCEPT {i}")
        for key, value in card.items():
            print(f"  {key.title():<10} {value}")
        print()
    print("Write the eight-line briefs in references/ideas.md. Choose the clearest premise.")
    print("Change one field if needed. Draw again if none of the concepts work.")


if __name__ == "__main__":
    main()
