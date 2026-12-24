# Film scripts

The films have music but no speech. Every word below is already on screen, so a voice-over is optional.

To add one, record each line inside its time, save it as `voice.wav`, then join it to the film. This turns the music down to a third and puts your voice on top:

```
ffmpeg -i site/film/main.mp4 -i voice.wav -filter_complex "[0:a]volume=0.33[music];[music][1:a]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.7:level=false[out]" -map 0:v -map "[out]" -c:v copy -c:a aac main-voice.mp4
```

This file is made from `art/film/films.mjs`. Change the words there, then run `node art/film/script.mjs`.

## Furrow in 90 seconds

`site/film/main.mp4`, 92 seconds, 1920 x 1080

| Time | Read aloud | Source shown |
|---|---|---|
| 0:00.0 to 0:05.0 | **Furrow** Farm advice that checks before it speaks. |  |
| 0:05.0 to 0:13.0 | **Every field has a history. Most tools forget it.** Researchers reviewed 181 AI systems for farming. They found memory reported in 6% of them. | Meghraoui and others, 2026 |
| 0:13.0 to 0:20.5 | **Push back, and AI models give in.** Researchers gave 12 AI models wrong farming claims. On average the models gave in five times as often. | SycoFarm, 2026 |
| 0:20.5 to 0:24.0 | **Furrow makes six checks first.** If one fails, the answer stops there. |  |
| 0:24.0 to 0:27.0 | **Your field** The crop, how old it is, and what was sprayed. |  |
| 0:27.0 to 0:30.0 | **The signs** One test you do by hand, to rule out a look-alike. |  |
| 0:30.0 to 0:33.0 | **The rain** The forecast for your village for the next 24 hours. |  |
| 0:33.0 to 0:36.0 | **The label** No dose without an official label for that crop and that problem. |  |
| 0:36.0 to 0:39.0 | **The cost** What treatment costs against what the lost crop would sell for. |  |
| 0:39.0 to 0:42.0 | **The source** Links to the pages the advice is based on. |  |
| 0:42.0 to 0:47.0 | **Tap a picture.** No typing needed. It can read the page aloud. |  |
| 0:47.0 to 0:51.5 | **One test by hand.** It rules out a look-alike before any advice. |  |
| 0:51.5 to 0:58.5 | **One question at a time.** It asks for a missing fact. It does not guess. |  |
| 0:58.5 to 1:05.5 | **A checked answer.** What to do now, what to avoid, and every check it made. |  |
| 1:05.5 to 1:13.0 | **It holds firm.** Without a new fact about the field, the answer stays the same. |  |
| 1:13.0 to 1:20.0 | **“I don’t know” is an answer too.** It writes a short note you can show to an expert. |  |
| 1:20.0 to 1:26.0 | **One field, one season, one record.** The field book stays on the phone. Furrow picks a day to look again, then asks if it worked. |  |
| 1:26.0 to 1:32.0 | **Furrow** Free, no account. For paddy, cotton and tomato, in English, Hindi and Telugu. | No agronomist has reviewed the advice yet. It shows no spray doses. |

## Furrow in 30 seconds, for phones

`art/film/furrow-30s-tall.mp4`, 31 seconds, 1080 x 1920

| Time | Read aloud | Source shown |
|---|---|---|
| 0:00.0 to 0:03.5 | **Furrow** Farm advice that checks before it speaks. |  |
| 0:03.5 to 0:08.5 | **Every field has a history.** Most farm tools forget it. Furrow keeps it on your phone. |  |
| 0:08.5 to 0:11.5 | **Six checks come first.** If one fails, the answer stops there. |  |
| 0:11.5 to 0:19.0 | **It asks. It does not guess.** Pictures first, one question at a time. |  |
| 0:19.0 to 0:25.5 | **Push back, and it holds firm.** Only a new fact about the field changes the answer. |  |
| 0:25.5 to 0:30.5 | **Furrow** Free, no account. For paddy, cotton and tomato, in English, Hindi and Telugu. | No agronomist has reviewed the advice yet. It shows no spray doses. |

## How Furrow works, step by step

`site/film/walkthrough.mp4`, 180 seconds, 1920 x 1080

| Time | Read aloud | Source shown |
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
