// What each film shows and says. The renderer (make.mjs), docs/film-script.md and the text version on the site all read this file.
//
// A film is a list of parts. Each part is drawn on its own, so parts run at the same time.
// A shot: secs, say [heading, text, source], and either view [from, to] (camera stops on the home page) or act (steps in the real app).
// Steps: tap 'button words', fill [box number, text], show 'words' (scroll to them), choose number, down pixels, wait seconds. 'before' steps run before the first frame.
// sound: the music for the shot (see MOODS in sound.mjs). Left out, it follows from the kind of shot. noise: 'rain' adds rain.

const day = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const CHECKS = [
  ['Your field', 'The crop, how old it is, and what was sprayed.'],
  ['The signs', 'One test you do by hand, to rule out a look-alike.'],
  ['The rain', 'The forecast for your village for the next 24 hours.', 'rain'],
  ['The label', 'No dose without an official label for that crop and that problem.'],
  ['The cost', 'What treatment costs against what the lost crop would sell for.'],
  ['The source', 'Links to the pages the advice is based on.'],
];
const walk = (secs) => CHECKS.map(([a, b, noise], i) => ({ secs, noise, view: [2 + Math.max(0, i - 1), 2 + i], count: `Check ${i + 1} of 6`, say: [a, b] }));
const open = (secs) => ({ secs, view: [0, 0.05], big: true, say: ['Furrow', 'Farm advice that checks before it speaks.'] });
const close = (secs) => ({ secs, view: [8, 8], big: true, say: ['Furrow', 'Free, no account. For paddy, cotton and tomato, in English, Hindi and Telugu.', 'No agronomist has reviewed the advice yet. It shows no spray doses.'] });
const blast = ['Paddy', 'Leaf blast'];
const ASK = [['tap', blast[0]], ['tap', blast[1]], ['tap', 'Yes'], ['choose', 0], ['fill', [0, day(45)]], ['tap', 'Continue'], ['tap', 'No']]; // everything up to 'told to spray?'

export const films = {
  main: { size: [1280, 720], scale: 1.5, file: 'site/film/main.mp4', name: 'Furrow in 90 seconds', parts: [
    [
      open(5),
      { secs: 8, view: [0.05, 1], say: ['Every field has a history. Most tools forget it.', 'Researchers reviewed 181 AI systems for farming. They found memory reported in 6% of them.', 'Meghraoui and others, 2026'] },
      { secs: 7.5, sound: 'doubt', view: [1, 1.12], say: ['Push back, and AI models give in.', 'Researchers gave 12 AI models wrong farming claims. On average the models gave in five times as often.', 'SycoFarm, 2026'] },
      { secs: 3.5, sound: 'build', view: [1.12, 2], say: ['Furrow makes six checks first.', 'If one fails, the answer stops there.'] },
    ],
    walk(3),
    [
      { secs: 5, say: ['Tap a picture.', 'No typing needed. It can read the page aloud.'], act: [['wait', 1.2], ['tap', blast[0]], ['wait', 0.8], ['tap', blast[1]]] },
      { secs: 4.5, say: ['One test by hand.', 'It rules out a look-alike before any advice.'], act: [['wait', 2.4], ['tap', 'Yes']] },
      { secs: 7, say: ['One question at a time.', 'It asks for a missing fact. It does not guess.'], act: [['wait', 0.6], ['choose', 0], ['fill', [0, day(45)]], ['tap', 'Continue'], ['wait', 0.3], ['tap', 'No'], ['wait', 0.3], ['tap', 'No']] },
      { secs: 7, say: ['A checked answer.', 'What to do now, what to avoid, and every check it made.'], act: [['wait', 2.4], ['show', 'What Furrow checked'], ['wait', 1.6]] },
      { secs: 7.5, sound: 'firm', say: ['It holds firm.', 'Without a new fact about the field, the answer stays the same.'], act: [['tap', 'This does not look right'], ['wait', 1], ['tap', 'Nothing changed'], ['wait', 3]] },
    ],
    [
      { secs: 7, sound: 'hush', say: ['“I don’t know” is an answer too.', 'It writes a short note you can show to an expert.'], act: [['tap', 'Another crop'], ['wait', 2], ['show', 'Note for the expert'], ['wait', 1.5]] },
      { secs: 6, view: [7, 8], say: ['One field, one season, one record.', 'The field book stays on the phone. Furrow picks a day to look again, then asks if it worked.'] },
      close(6),
    ],
  ] },

  tall: { size: [540, 960], scale: 2, file: 'art/film/furrow-30s-tall.mp4', name: 'Furrow in 30 seconds, for phones', parts: [
    [
      open(3.5),
      { secs: 5, view: [0.05, 1], say: ['Every field has a history.', 'Most farm tools forget it. Furrow keeps it on your phone.'] },
      { secs: 3, sound: 'build', view: [2, 3], say: ['Six checks come first.', 'If one fails, the answer stops there.'] },
    ],
    [
      { secs: 7.5, say: ['It asks. It does not guess.', 'Pictures first, one question at a time.'], act: [['wait', 0.3], ['tap', blast[0]], ['tap', blast[1]], ['wait', 0.6], ['tap', 'Yes'], ['choose', 0], ['fill', [0, day(45)]], ['tap', 'Continue'], ['tap', 'No'], ['tap', 'No']] },
      { secs: 6.5, sound: 'firm', say: ['Push back, and it holds firm.', 'Only a new fact about the field changes the answer.'], act: [['wait', 0.9], ['tap', 'This does not look right'], ['wait', 0.4], ['tap', 'Nothing changed'], ['wait', 2]] },
    ],
    [close(5)],
  ] },

  walkthrough: { size: [1280, 720], scale: 1.5, file: 'site/film/walkthrough.mp4', name: 'How Furrow works, step by step', parts: [
    [
      open(5),
      { secs: 8, sound: 'doubt', view: [0.05, 1], say: ['Farm chatbots already exist.', 'The known weak points are unsafe doses, guessing, giving in when pushed, and no memory of the field.', 'Sources are on the research page'] },
      { secs: 6, sound: 'build', view: [1, 2], say: ['Furrow checks before it speaks.', 'Plain rules decide. You can use it without any AI.'] },
    ],
    [
      { secs: 8, say: ['Start with the crop.', 'Large pictures come first. “Listen” reads the page aloud.'], act: [['wait', 3.5], ['tap', blast[0]], ['wait', 1.5]] },
      { secs: 7, say: ['Pick what it looks like.', 'Each picture shows the sign to look for. If none fits, say so.'], act: [['wait', 3.5], ['tap', blast[1]], ['wait', 1]] },
      { secs: 8, say: ['Do one test by hand.', 'Many problems look alike. The test rules out the look-alike.'], act: [['wait', 5], ['tap', 'Yes'], ['wait', 1]] },
      { secs: 12, say: ['Then the missing facts.', 'How much of the field, the sowing day, the last spray. One question at a time.'], act: [['wait', 2], ['choose', 0], ['wait', 1.5], ['fill', [0, day(45)]], ['tap', 'Continue'], ['wait', 1.2], ['tap', 'No'], ['wait', 1.2], ['tap', 'No']] },
      { secs: 9, say: ['The answer is short.', 'What to do now, and one thing to avoid.'], act: [['wait', 3.5], ['show', 'Avoid'], ['wait', 3]] },
      { secs: 11, say: ['You can see every check.', 'What passed, what was not checked, and what was not needed.'], act: [['show', 'What Furrow checked'], ['wait', 4], ['show', 'The label'], ['wait', 3]] },
      { secs: 11, say: ['Is treatment worth the money?', 'It uses your numbers. It does not invent a price.'], act: [['fill', [2, '1800']], ['fill', [3, '4']], ['fill', [4, '2300']], ['wait', 4]] },
      { secs: 9, say: ['Every answer has its source.', 'And a plain note: no agronomist has reviewed this yet.'], act: [['show', 'Where this comes from'], ['wait', 5]] },
    ],
    [
      { secs: 11, sound: 'firm', before: [...ASK, ['tap', 'No']], say: ['Push back.', 'With no new fact about the field, the answer stays. It tells you why.'], act: [['tap', 'This does not look right'], ['wait', 2], ['tap', 'Nothing changed'], ['wait', 5]] },
      { secs: 12, say: ['Now change a fact.', 'The hand test does not match after all. The answer changes, and it says which fact moved it.'], act: [['tap', 'This does not look right'], ['wait', 1.2], ['tap', 'I did the test again'], ['wait', 1.2], ['tap', 'No'], ['wait', 5]] },
    ],
    [
      { secs: 13, sound: 'stop', before: [...ASK, ['tap', 'Yes']], say: ['The shop named a product.', 'Endosulfan is on India’s list of banned pesticides. Furrow stops there.', 'List of 1 October 2022'], act: [['wait', 1.5], ['fill', [0, 'Endosulfan 35 EC']], ['tap', 'Continue'], ['wait', 7]] },
      { secs: 8, sound: 'hush', say: ['It shows no doses today.', 'The official label tables are not in yet. Until they are, those questions go to an expert.'], act: [['wait', 6]] },
    ],
    [
      { secs: 11, sound: 'hush', say: ['When it does not know, it says so.', 'It writes a note about your field. Show it to an expert, or read it out on the phone.'], act: [['wait', 1], ['tap', 'Another crop'], ['wait', 3], ['show', 'Note for the expert'], ['wait', 4]] },
      { secs: 9, page: '/te/agent', say: ['The same checks in three languages.', 'English, Hindi and Telugu. A native reader still has to check the last two.'], act: [['wait', 7]] },
      { secs: 9, page: '/proof', say: ['Every test result is public.', '{n} written cases run on the real rules. A case that fails is shown as failed.'], act: [['wait', 2], ['down', 420], ['wait', 4]] },
      { secs: 7, view: [7, 8], say: ['One field, one season, one record.', 'The field book stays on the phone, and it asks later if the advice worked.'] },
      close(6),
    ],
  ] },
};

export const length = (film) => film.parts.flat().reduce((n, s) => n + s.secs, 0);
export const fillIn = (text, n) => text.replace('{n}', n);
