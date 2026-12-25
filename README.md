# Furrow

https://github.com/user-attachments/assets/22d7f438-af7d-4777-a8c0-3da85f48a717

Furrow in one minute. It starts muted, so turn the sound on. If it does not play here, [watch it on the site](https://furrow-ruddy.vercel.app/#film).

Farm advice that checks before it speaks. For small farmers in India who grow paddy, cotton or tomato, in English, Hindi and Telugu.

A farmer picks a crop and a picture of the problem, does one test by hand, and answers a few short questions. Furrow then ends in one of three ways:

1. A checked answer, with its sources.
2. One question, because a fact is missing.
3. "I don't know", with a note to show an expert.

Fixed rules decide, in the browser. The same facts always give the same result. If someone argues without a new fact about the field, the answer stays the same.

## What it cannot do yet

- **It shows no spray doses.** Doses may only come from official label tables, and `content/labels.json` has no rows yet.
- **No agronomist has reviewed the advice.** Every answer says so.
- **No native Hindi or Telugu reader has checked the text.**
- The banned product list is dated 1 October 2022. Later bans are not caught.

## Run it

You need Node 22 or newer. There is nothing to install.

```
npm run dev     # builds, then serves http://localhost:4173
npm test        # rules, field book, pages, scene and AI tests
npm run build   # writes the site to dist/
```

## Where things are

| Path | What it holds |
|---|---|
| `content/` | Problems, label rows, banned products, test cases, research sources |
| `src/en.mjs`, `hi.mjs`, `te.mjs` | Every word on the site, in the same shape |
| `src/pages.mjs` | Page templates |
| `site/js/engine.mjs` | The rules |
| `site/js/fieldbook.mjs` | The record of each field, kept in the browser |
| `src/ai.mjs`, `api/ask.mjs` | The optional AI |
| `art/` | Blender model of the farm, and the films |
| `docs/` | [Research](docs/research.md), [design](docs/design.md), [film scripts](docs/film-script.md), [how to make films like these for any product](docs/film-guide.md) |

## Add a dose

Every dose needs a row in `content/labels.json`, copied from the official "Major Uses of Pesticides" tables. Without a row for that product, crop and problem, Furrow sends the farmer to an expert. `tests/engine.test.mjs` shows what a row looks like and checks that no dose can appear without one.

## Turn on the AI (optional)

The site works fully without it. With it, a farmer can type, speak or send a photo. The AI turns that into facts, the farmer checks them, and the same rules decide. It can also reword steps the rules chose. A reply that adds a product or number is thrown away.

1. Create a [Vercel AI Gateway](https://vercel.com/docs/ai-gateway) key **with a spending limit**. Anyone who opens the site can use the AI, and you pay for it.
2. Add it in Vercel as `AI_GATEWAY_API_KEY`, for both the build and the function, then deploy again.
3. To use another model, set `AI_GATEWAY_MODEL`. The default is `anthropic/claude-opus-5.6`, which needs 30-day data retention.

Never put the key in a file here.

## Make the films again

Needs Chrome, ffmpeg and `playwright-core`, with the preview running on port 4180. `art/film/launch.mjs` draws the short films (`main`, `linkedin`, `tall`) and `art/film/make.mjs` draws the walkthrough; the steps are at the top of each. The words live in `art/film/films.mjs`.

The music and button sounds are made by `art/film/sound.mjs`, so there is no recording to license. To change only the sound, run `node art/film/sound.mjs main` (or `linkedin`, `tall`, `walkthrough`).

## Before you charge for it

Vercel's free plan and Open-Meteo's free weather service are for non-commercial use only.

## Licence

Code: [MIT](LICENSE). Fonts: see `site/fonts/README.txt`. Weather: [Open-Meteo](https://open-meteo.com/), CC BY 4.0.
