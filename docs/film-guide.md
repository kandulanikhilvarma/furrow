# How to make a product film

A short guide from making the four Furrow films. It works for any product you can show on a screen.

Sound helps, but it does not hold people by itself. They stay when each few seconds give them a reason to. Do steps 1 to 3 well before you touch music.

## 1. Decide one thing

Fill in this sentence first:

> After watching, **[one kind of person]** should believe **[one claim]** and do **[one action]**.

Furrow's was: a small farmer should believe it checks before it speaks, and try it on one field. If a shot does not help that sentence, cut it.

## 2. Pick the length

| Film | Length | Shape | Where | Job |
|---|---|---|---|---|
| Main | About 60 s | Wide, 1920 x 1080 | Top of your website, README | Explain the idea |
| Feed cut | About 60 s | 4:5, 1080 x 1350 | LinkedIn | Stop the scroll, reach people who may back you |
| Short cut | 15 to 30 s | Tall, 1080 x 1920 | Reels, Shorts, TikTok, WhatsApp | Make people curious |
| Walkthrough | 2 to 4 min | Wide | Help page, sales email | Prove it works |

Make the main film first. The feed cut is the same shots laid out again for an upright screen. The short cut is its strongest shots, in the same order.

Our first main film ran 92 seconds and opened on the name. The second runs 60 and opens on the problem. We cut whole ideas to get there, not words.

## 3. Write the shots

One idea per shot. Write the words before you record anything.

| Part | Share of the film | What to show | Example |
|---|---|---|---|
| Hook | First 2 to 4 s | The problem or the surprise. No logo | "Tell an AI it is wrong. Too often, it gives in." |
| Problem | 10 to 15% | What goes wrong today, with a source | One number, and where it came from |
| Product | 50 to 60% | The real thing in use, one step at a time | Tap a picture, answer a question, get a result |
| Proof | 10 to 15% | The hardest case, or an honest limit | It refuses a banned product |
| Size | One shot near the end | How many people have this problem, with a source | "146 million farm holdings in India" |
| Close | Last 5 s | Name and one action | "Try it on one field" |

Good habits:

- In a short film, keep most shots between 1.5 and 3.5 seconds. In a walkthrough, 5 to 12.
- Pay the hook off. Ours says AI gives in when pushed, so halfway through we push Furrow and it does not.
- Put the most dramatic real moment at about two thirds, where people start to leave. Ours is the banned product.
- Have words and picture on the very first frame, so a still preview is never empty.
- Use a headline of up to 7 words, plus one short sentence. Read it aloud twice. If you can't finish in time, cut words.
- Show the real product. Never fake a screen, a number, a customer or a quote.
- Change something at each cut: the place, the size, the colour or the pace. We start at night and the name arrives with the sunrise. The full red screen appears once.
- Move the camera to the thing you are talking about. A whole screen on a small phone is too small to read.

## 4. Make it work with the sound off

Some people will watch muted. Put every key word on screen, in large type, away from the edges that phone apps cover with buttons. Then play it muted to someone new and ask what the product does.

## 5. Add sound

Five layers, in this order:

1. **Music bed.** Quiet, steady, no singing. 80 to 100 beats a minute suits a walkthrough. About 120 suits a launch film.
2. **Cuts on the beat.** At 80 beats a minute a beat is 0.75 s, so shots of 3, 4.5 or 6 s end on one. At 120 it is 0.5 s.
3. **Small effects.** A soft tap when a button is pressed, a short sweep when the scene changes. Only where something happens on screen.
4. **Quiet before the big moment.** Stop the music just before the point that matters most. In both films it stops when the banned product is caught.
5. **Weight.** A low thud on the three or four cuts that matter, and a rising sound just before one. More than that and none of them count.

Change the mood when the story changes: open and light for the start, a little tense for the problem, fuller for the product, calm for the close. Start and end with the same few notes so people remember them.

**Loudness:** about -14 LUFS for social media and -17 for a website, with peaks below -1 dB. LUFS is a measure of how loud something feels; many editors show it.

**Never autoplay with sound on your website.** Let people press play.

**Music rights:** use music you made, or a track whose licence covers business use, and save a copy of that licence. Being allowed to use a song in a personal post does not mean a business may use it.

## 6. Build it

**Without code**

1. Record the product with a screen recorder at full size. Hide notifications and personal data.
2. Put the shots in a video editor, such as CapCut, DaVinci Resolve or Canva.
3. Add the words, then the music, then the effects.
4. Export as MP4 (H.264 picture, AAC sound, 30 or 60 frames a second).

To put a music file under a finished 60-second film, with a two-second fade at the end:

```
ffmpeg -i film.mp4 -stream_loop -1 -i music.mp3 -filter_complex "[1:a]loudnorm=I=-17:TP=-2,afade=t=out:st=58:d=2[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -t 60 film-music.mp4
```

Change `58` and `60` to match your film.

**With this project's code**

Useful when the product changes often, because one command makes the film again.

| File | What it does | For another product |
|---|---|---|
| `art/film/films.mjs` | Words, times and taps for each shot | Rewrite it |
| `art/film/launch.mjs` | Draws the short films, one exact frame at a time | Change the page addresses |
| `art/film/stage.mjs` | Camera moves, words, taps and effects for the short films | Change `SCENES` and the colours |
| `art/film/make.mjs` | Films the walkthrough in Chrome | Change the page addresses and the parts of the page it looks for (`/agent`, `#app`, `.scene`, `[data-view]`) |
| `art/film/sound.mjs` | Makes the music and effects | Reuse it. Change `CHORDS`, `MOODS` and the four notes in `tune` so it sounds like you |
| `art/film/script.mjs` | Writes the text for a voice-over | Reuse it |

## 7. Put it in the right places

| Place | File | Watch out for |
|---|---|---|
| Website | `site/film/main.mp4` | Give it a poster and the words as text. No autoplay |
| GitHub README | The same film, under 10 MB on a free plan | GitHub plays a video only from its own upload address. Edit the README on github.com, drag the file in, and keep the address it makes alone on its own line. It starts muted, so say that it has sound |
| LinkedIn | `art/film/furrow-linkedin.mp4` | Upload the file itself. Feeds start muted, so the first two lines on screen do the work. Put the link in the post |
| Reels, Shorts, WhatsApp | `art/film/furrow-30s-tall.mp4` | Phone apps cover the top and bottom edges with buttons |

If you want investors to watch, show the size of the problem and proof that the product works. Leave out promises you cannot source.

## 8. Check before you post

- [ ] The first 3 seconds make sense alone
- [ ] It makes sense muted
- [ ] It sounds fine on a phone speaker and on headphones
- [ ] The words are readable on a small phone
- [ ] Every claim is true and has a source
- [ ] No personal data on any screen
- [ ] You hold the rights to the music, pictures and fonts
- [ ] It ends with one clear action

## 9. Learn from the numbers

After a few days, open the audience retention graph in YouTube Studio, or the closest thing your app offers.

| What you see | What it may mean | Try |
|---|---|---|
| Big drop in the first seconds | The hook is slow, or the title promised something else | Start with your strongest shot |
| A dip in the middle | People skip or leave at that shot | Shorten or remove it |
| A bump | People watch that part again | Move it earlier, or make it the short cut |
| Good watch time, few clicks | The close is weak | Ask for one action |

Change one thing at a time, or you won't know what helped.

## Prompt to reuse

Paste this into an AI tool and fill in the brackets:

> Write a shot list for a [60]-second product film. Product: [what it does]. Viewer: [one kind of person]. They should believe [one claim] and then [one action]. Real screens I can record: [list]. Facts I can prove, with sources: [list]. Give a table with start time, seconds, headline (7 words at most), one short sentence, what is on screen, music mood and sound effect. Hook in the first 3 seconds. One idea per shot. Every shot a multiple of 0.5 seconds, most of them 1.5 to 3.5. Pay the hook off in the middle. Give the size of the problem before the close. Use only the facts I listed.

## Sources

- [TikTok for Business, Creative Codes](https://ads.tiktok.com/business/en/blog/creative-best-practices-top-performing-ads): early hook, clear structure, words on screen, sound. These are TikTok's own findings about ads.
- [YouTube Help, audience retention](https://support.google.com/youtube/answer/9314415?hl=en): how to read dips and bumps.

- [Y Combinator, how to make launch videos](https://www.ycombinator.com/library/fY-this-is-how-you-should-actually-make-launch-videos), [Speedrun, how to make a viral launch video](https://speedrun.substack.com/p/how-to-make-a-viral-launch-video) and [Motion, how startups use demo videos](https://www.motiontheagency.com/blog/how-startups-use-demo-videos): what we looked at before the second version.
- [GitHub Docs, attaching files](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/attaching-files): the size limit and upload address.

The shot lengths, percentages and loudness numbers are our own working choices, not rules from these sources.
