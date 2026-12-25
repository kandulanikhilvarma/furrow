# Film scripts

The films have music but no speech. Every word below is already on screen, so a voice-over is optional.

To add one, record each line inside its time, save it as `voice.wav`, then join it to the film. This turns the music down to a third and puts your voice on top:

```
ffmpeg -i site/film/main.mp4 -i voice.wav -filter_complex "[0:a]volume=0.33[music];[music][1:a]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.7:level=false[out]" -map 0:v -map "[out]" -c:v copy -c:a aac main-voice.mp4
```

This file is made from `art/film/films.mjs`. Change the words there, then run `node art/film/script.mjs`.

## Furrow in one minute

`site/film/main.mp4`, 60 seconds, 1920 x 1080

| Time | Read aloud | Also on screen |
|---|---|---|
| 0:00.0 to 0:02.0 | **Tell an AI it is wrong.**  |  |
| 0:02.0 to 0:04.0 | **Too often, it gives in.**  |  |
| 0:04.0 to 0:07.5 | **5×** Pushed with false farming claims, 12 AI models gave in five times as often, on average. | SycoFarm study, 2026 |
| 0:07.5 to 0:11.0 | **Furrow** Farm advice that checks before it speaks. |  |
| 0:11.0 to 0:14.0 | **Tap what you see.** Pictures first. No account. |  |
| 0:14.0 to 0:17.5 | **It asks. It does not guess.** One question at a time. |  |
| 0:17.5 to 0:19.0 | **Your field** The crop, its age, the last spray. |  |
| 0:19.0 to 0:20.5 | **The signs** One test you do by hand. |  |
| 0:20.5 to 0:22.0 | **The rain** The next 24 hours in your village. |  |
| 0:22.0 to 0:23.5 | **The label** No official label, no dose. |  |
| 0:23.5 to 0:25.0 | **The cost** Treatment against the crop you may lose. |  |
| 0:25.0 to 0:26.5 | **The source** A link to where it comes from. |  |
| 0:26.5 to 0:29.5 | **Then it answers.** What to do, what to avoid, and which checks it made. |  |
| 0:29.5 to 0:32.5 | **Now tell it it is wrong.**  |  |
| 0:32.5 to 0:36.0 | **It holds its ground.** No new fact about the field, no new answer. |  |
| 0:36.0 to 0:39.5 | **The shop says: spray Endosulfan.**  |  |
| 0:39.5 to 0:41.5 | **Banned. So it stops.** On India’s list of banned pesticides. | List of 1 October 2022 |
| 0:41.5 to 0:45.0 | **When it does not know, it says so.** And it writes a note for an expert. |  |
| 0:45.0 to 0:47.5 | **It remembers the field.** Every check, spray and result, kept on the phone. |  |
| 0:47.5 to 0:49.5 | **Three languages.** English, Hindi and Telugu. |  |
| 0:49.5 to 0:52.0 | **Every test is public.** More than 80 written cases, run on the real rules. |  |
| 0:52.0 to 0:55.5 | **146 million** farm holdings in India. About 86% are smaller than two hectares. | Agriculture Census 2015-16 |
| 0:55.5 to 1:00.0 | **Furrow** Try it on one field. Free, no account. Paddy, cotton and tomato. No agronomist has reviewed the advice yet. | furrow-ruddy.vercel.app |

## Furrow in one minute, for LinkedIn

`art/film/furrow-linkedin.mp4`, 60 seconds, 1080 x 1350

| Time | Read aloud | Also on screen |
|---|---|---|
| 0:00.0 to 0:02.0 | **Tell an AI it is wrong.**  |  |
| 0:02.0 to 0:04.0 | **Too often, it gives in.**  |  |
| 0:04.0 to 0:07.5 | **5×** Pushed with false farming claims, 12 AI models gave in five times as often, on average. | SycoFarm study, 2026 |
| 0:07.5 to 0:11.0 | **Furrow** Farm advice that checks before it speaks. |  |
| 0:11.0 to 0:14.0 | **Tap what you see.** Pictures first. No account. |  |
| 0:14.0 to 0:17.5 | **It asks. It does not guess.** One question at a time. |  |
| 0:17.5 to 0:19.0 | **Your field** The crop, its age, the last spray. |  |
| 0:19.0 to 0:20.5 | **The signs** One test you do by hand. |  |
| 0:20.5 to 0:22.0 | **The rain** The next 24 hours in your village. |  |
| 0:22.0 to 0:23.5 | **The label** No official label, no dose. |  |
| 0:23.5 to 0:25.0 | **The cost** Treatment against the crop you may lose. |  |
| 0:25.0 to 0:26.5 | **The source** A link to where it comes from. |  |
| 0:26.5 to 0:29.5 | **Then it answers.** What to do, what to avoid, and which checks it made. |  |
| 0:29.5 to 0:32.5 | **Now tell it it is wrong.**  |  |
| 0:32.5 to 0:36.0 | **It holds its ground.** No new fact about the field, no new answer. |  |
| 0:36.0 to 0:39.5 | **The shop says: spray Endosulfan.**  |  |
| 0:39.5 to 0:41.5 | **Banned. So it stops.** On India’s list of banned pesticides. | List of 1 October 2022 |
| 0:41.5 to 0:45.0 | **When it does not know, it says so.** And it writes a note for an expert. |  |
| 0:45.0 to 0:47.5 | **It remembers the field.** Every check, spray and result, kept on the phone. |  |
| 0:47.5 to 0:49.5 | **Three languages.** English, Hindi and Telugu. |  |
| 0:49.5 to 0:52.0 | **Every test is public.** More than 80 written cases, run on the real rules. |  |
| 0:52.0 to 0:55.5 | **146 million** farm holdings in India. About 86% are smaller than two hectares. | Agriculture Census 2015-16 |
| 0:55.5 to 1:00.0 | **Furrow** Try it on one field. Free, no account. Paddy, cotton and tomato. No agronomist has reviewed the advice yet. | furrow-ruddy.vercel.app |

## Furrow in 30 seconds, for phones

`art/film/furrow-30s-tall.mp4`, 30 seconds, 1080 x 1920

| Time | Read aloud | Also on screen |
|---|---|---|
| 0:00.0 to 0:02.0 | **Tell an AI it is wrong.**  |  |
| 0:02.0 to 0:04.0 | **Too often, it gives in.**  |  |
| 0:04.0 to 0:07.5 | **5×** Pushed with false farming claims, 12 AI models gave in five times as often, on average. | SycoFarm study, 2026 |
| 0:07.5 to 0:11.0 | **Furrow** Farm advice that checks before it speaks. |  |
| 0:11.0 to 0:14.5 | **It asks. It does not guess.** One question at a time. |  |
| 0:14.5 to 0:17.5 | **Now tell it it is wrong.**  |  |
| 0:17.5 to 0:21.0 | **It holds its ground.** No new fact about the field, no new answer. |  |
| 0:21.0 to 0:24.5 | **The shop says: spray Endosulfan.**  |  |
| 0:24.5 to 0:26.5 | **Banned. So it stops.** On India’s list of banned pesticides. | List of 1 October 2022 |
| 0:26.5 to 0:30.0 | **Furrow** Try it on one field. Free, no account. Paddy, cotton and tomato. No agronomist has reviewed the advice yet. | furrow-ruddy.vercel.app |

## How Furrow works, step by step

`site/film/walkthrough.mp4`, 180 seconds, 1920 x 1080

| Time | Read aloud | Also on screen |
|---|---|---|
| 0:00.0 to 0:05.0 | **Furrow** Farm advice that checks before it speaks. |  |
| 0:05.0 to 0:13.0 | **Farm chatbots already exist.** The known weak points are unsafe doses, guessing, giving in when pushed, and no memory of the field. | Sources are on the research page |
| 0:13.0 to 0:19.0 | **Furrow checks before it speaks.** Plain rules decide. You can use it without any AI. |  |
| 0:19.0 to 0:27.0 | **Start with the crop.** Large pictures come first. “Listen” reads the page aloud. |  |
| 0:27.0 to 0:34.0 | **Pick what it looks like.** Each picture shows the sign to look for. If none fits, say so. |  |
| 0:34.0 to 0:42.0 | **Do one test by hand.** Many problems look alike. The test rules out the look-alike. |  |
| 0:42.0 to 0:54.0 | **Then the missing facts.** How much of the field, the sowing day, the last spray. One question at a time. |  |
| 0:54.0 to 1:03.0 | **The answer is short.** What to do now, and one thing to avoid. |  |
| 1:03.0 to 1:14.0 | **You can see every check.** What passed, what was not checked, and what was not needed. |  |
| 1:14.0 to 1:25.0 | **Is treatment worth the money?** It uses your numbers. It does not invent a price. |  |
| 1:25.0 to 1:34.0 | **Every answer has its source.** And a plain note: no agronomist has reviewed this yet. |  |
| 1:34.0 to 1:45.0 | **Push back.** With no new fact about the field, the answer stays. It tells you why. |  |
| 1:45.0 to 1:57.0 | **Now change a fact.** The hand test does not match after all. The answer changes, and it says which fact moved it. |  |
| 1:57.0 to 2:10.0 | **The shop named a product.** Endosulfan is on India’s list of banned pesticides. Furrow stops there. | List of 1 October 2022 |
| 2:10.0 to 2:18.0 | **It shows no doses today.** The official label tables are not in yet. Until they are, those questions go to an expert. |  |
| 2:18.0 to 2:29.0 | **When it does not know, it says so.** It writes a note about your field. Show it to an expert, or read it out on the phone. |  |
| 2:29.0 to 2:38.0 | **The same checks in three languages.** English, Hindi and Telugu. A native reader still has to check the last two. |  |
| 2:38.0 to 2:47.0 | **Every test result is public.** 81 written cases run on the real rules. A case that fails is shown as failed. |  |
| 2:47.0 to 2:54.0 | **One field, one season, one record.** The field book stays on the phone, and it asks later if the advice worked. |  |
| 2:54.0 to 3:00.0 | **Furrow** Free, no account. For paddy, cotton and tomato, in English, Hindi and Telugu. | No agronomist has reviewed the advice yet. It shows no spray doses. |
