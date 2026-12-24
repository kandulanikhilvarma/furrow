# Design

## The idea

One field, seen from the ground, that turns into the record of a season, then into six checks, then into a small farm seen from above. The scroll moves the camera. Nothing moves by itself.

The method comes from [bindwell.com](https://bindwell.com/en-us): one fixed scene behind a long scroll, one colour, a narrow text column, no cards. The drawings, words and code are our own.

## Type

| Text | Size and line at 1440 px | Letter spacing |
|---|---|---|
| Name | 116 / 116 px | -0.07em |
| Heading | 61 / 66 px, weight 400 | -0.04em |
| Body | 21.6 / 32.4 px | none |
| Notes | 13 to 16.5 px | none |

- English: TeX Gyre Pagella. Hindi: Tiro Devanagari Hindi. Telugu: Tiro Telugu. All three are served from the site, so every device shows the same letters.
- Hindi and Telugu get taller lines and no negative spacing. Tight spacing breaks joined letters.
- Text columns stop at 640 px.

## Colour

| Name | Value | Use |
|---|---|---|
| Paper | `#f7faf5` | Background |
| Ink | `#12301f` | Headings and key sentences |
| Soft | `#5a7063` | Supporting text |
| Green | `#1f7a3d` | Buttons, links, drawings |
| Deep | `#165c2d` | Button pressed |
| Pale | `#dcebd8` | Choices, highlights |
| Line | `#c3d6c1` | Rules and borders |
| Stop | `#b3261e` | Warnings in the app only |

## Rules

- No rounded corners, no cards, no shadows.
- One main button per screen, and it says what happens.
- Pictures before words in the app. Large touch areas. Every answer can be read aloud.
- Red means stop. It is used for nothing else.
- Films never start by themselves, and their words are on the page as text.

## The scene

`art/farm.py` models the farm in Blender and writes `site/img/farm.bin` (134 KB). `site/js/scene.mjs` draws it with plain WebGL. Phones with little memory, data-saver mode and anyone who asks for less motion get still drawings. The app page never loads the scene.

The still picture of the field shows first. The scene is built after the page has loaded, in short pieces, so the page still answers taps and scrolling while it is made.
