# Choose a game

Write down the concept before browsing images. Early references can silently turn unrelated prompts into the same moonlit scene with water and lights to collect.

| Request | Approach |
|---|---|
| Open brief or a surprise | Run `python scripts/ideas.py` for three concepts. |
| A theme or genre | Keep it with `--fix "setting=restaurant kitchen" --fix genre=rhythm`. |
| Action, setting and goal already specified | Write the brief directly. |
| Several games or previous projects | Add `--avoid "desert,racing,drift"`. Check existing project names or ask for missing context when it matters. |

The generator keeps recent choices in `.ideas.json` in the working directory. Use `--history PATH` for a separate series. A seed reproduces a draw given the same history. The tags `water`, `night`, `quiet`, `animal` and `glow` are excluded by default. Use `--allow water,night` when requested. Fixed fields override the filters.

Pick the concept that can be explained most clearly. Change one incompatible field or draw again. Tell the user the premise. Keep the random draw itself out of the pitch unless useful.

## Eight-line brief

1. Who are you, what must you do and what gets in the way?
2. Which single verb do you repeat every couple of seconds?
3. What do you sacrifice by making one choice over another?
4. How do you lose and how do you win?
5. What can a first-time player see and touch in ten seconds?
6. Which camera makes the decision clearest?
7. What are the lighting, dominant color, player color and danger color?
8. Which two familiar elements will you leave out?

## Three checks

- **Gray box.** Play with plain cubes. The choice should already hold interest.
- **Similarity.** Compare genre, setting, hero, verb, pressure, camera and palette against previous games and the four examples. For an open brief, aim to change at least five of the seven. Preserve explicit user choices.
- **Studio identity.** Place screenshots side by side. Look for consistent craftsmanship and immediately distinguishable games.

## Worked example

A rhythm game in a print shop pairs two sisters who refuse to speak with a catching mechanic. Every mistake permanently changes the level. A fixed side view and the ink preset complete the draw.

1. Two sisters catch pages in time with a rotary press. Dropped pages jam rollers for the rest of the song.
2. Catch.
3. Each hand controls one sister. Helping the slower one leaves the other exposed.
4. A jammed machine ends the run. Finish the print edition to win.
5. One slow page drops on the first beat over one sister.
6. A fixed side view keeps both drops visible.
7. Cream paper and black ink, with red reserved for errors.
8. No night setting or collectibles.

The permanent mistake becomes a jammed roller. The two sisters become the player's hands. Make the fields affect each other this directly. Develop an original setting for the actual game.
