# Gameplay

Tune movement in gray boxes. Add failure, success and a meaningful choice. Implement both bots and run [the tests](testing.md) before starting art.

## Find the trade-off

A switch can help one platform while reversing the next. Drifting can trade speed now for boost later. Six squads must split across three fronts. If repeating one action always wins, give that action a cost.

| Genre | What to test |
|---|---|
| Racing | Drivers share physics, rivals make mistakes and braking sometimes pays off. |
| Platformer | Buffer jumps, allow late takeoff, cut jumps on release, signal danger and respawn within a second. |
| Strategy | Explain matchups visually, reward flanking, accept single-tap orders and allow planning time. |
| Puzzle | Combine one rule in several ways. Teach it silently in level one. Offer immediate undo or reset. |
| Fighting | Show anticipation, impact and recovery. Try three frames of hit stop. |
| Stealth | Show sight lines and open an escape route after detection. |
| Management | Keep two or three achievable demands active. Telegraph failure. |
| Defense | Show incoming routes early. Make repairs compete with upgrades. |
| Rhythm | Show and sound the pulse. Start with a 0.1 s timing window and a distinct miss sound. |
| Board and cards | Preview outcomes, keep turns short and break deadlocks by making one side yield. |

## Response and pacing

Respond within 100 ms through motion, material particles and sound. Reserve camera shake for large impacts. Consider flashes where appropriate. Smooth transitions.

Let a competent bot play several times. It should usually win while spending resources or losing units. For a timed challenge start with two to three times the bot's completion time. Check for stuck characters before interpreting repeated losses as difficulty.

Introduce a forgiving challenge in ten seconds. Show a one-line hint when needed. Explain a loss with a useful clue such as “Watch for the red warning light before a press drops.”

## Touch and endings

Use the shell's `touch` stick and buttons. Consider automatic throttle for cars. Offer tap equivalents for clicks. Set `minWidth` for portrait play and avoid hover-only actions.

Aim for a one-to-four-minute round when the brief leaves duration open. Wrap optional `localStorage` record access in `try/catch`.

Before delivery, update the brief, repeat the similarity check, explain remaining warnings and confirm that a new player can begin without reading the help. Use original names, characters and settings.
