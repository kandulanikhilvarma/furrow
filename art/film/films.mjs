// What each film shows and says. The renderers (launch.mjs and make.mjs), docs/film-script.md and the text version on the site all read this file.
//
// There are two kinds of film. A launch film (launch: true) is fast and cut to a beat; launch.mjs draws it. The walkthrough is slow and complete; make.mjs draws it.
// A film is a list of parts, and a part is a list of shots. Every shot has secs and say [heading, text, source].
//
// Launch shots: scene (a camera move on the farm, see SCENES in stage.mjs), app (steps in the real app, below), or both.
//   app: { page, before: [steps], do: [[second, step...]], cam: [[second, what to look at, zoom, tilt]] }. The camera finds the words you name and moves to them.
//   steps: 'tap' words, 'choose' number, 'fill' box number, text; 'type' box number, text, seconds. A cam target is words, a page height in pixels, or a CSS selector starting with a dot.
//   look: how the words are set (hook, title, number, stop; left out: beside the app). hit: a low thud on the cut. rise: a sound that climbs to the next cut.
// Walkthrough shots: either view [from, to] (camera stops on the home page) or act (steps in the real app).
//   Steps: tap 'button words', fill [box number, text], show 'words' (scroll to them), choose number, down pixels, wait seconds. 'before' steps run before the first frame.
// sound: the music for the shot (see MOODS in sound.mjs). Left out, it follows from the kind of shot. noise: 'rain' adds rain.

const day = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const CHECKS = [
  ['Your field', 'The crop, its age, the last spray.'],
  ['The signs', 'One test you do by hand.'],
  ['The rain', 'The next 24 hours in your village.', 'rain'],
  ['The label', 'No official label, no dose.'],
  ['The cost', 'Treatment against the crop you may lose.'],
  ['The source', 'A link to where it comes from.'],
];
const open = (secs) => ({ secs, view: [0, 0.05], big: true, say: ['Furrow', 'Farm advice that checks before it speaks.'] });
const close = (secs) => ({ secs, view: [8, 8], big: true, say: ['Furrow', 'Free, no account. For paddy, cotton and tomato, in English, Hindi and Telugu.', 'No agronomist has reviewed the advice yet. It shows no spray doses.'] });
const blast = ['Paddy', 'Leaf blast'];
const ASK = [['tap', blast[0]], ['tap', blast[1]], ['tap', 'Yes'], ['choose', 0], ['fill', [0, day(45)]], ['tap', 'Continue'], ['tap', 'No']]; // everything up to 'told to spray?'

// The launch films share these shots. Every length is a whole number of beats (half a second), so every cut lands on one.
const READY = [['tap', 'Paddy'], ['tap', 'Leaf blast'], ['tap', 'Yes'], ['choose', 0], ['fill', 0, day(45)], ['tap', 'Continue'], ['tap', 'No']]; // as ASK, for launch.mjs
const PUSH = ['tap', 'This does not look right'], SAME = ['tap', 'Nothing changed'];
const shot = {
  wrong: { secs: 2, look: 'hook', scene: 'night', sound: 'dark', say: ['Tell an AI it is wrong.', ''] },
  gives: { secs: 2, look: 'hook', scene: 'night', sound: 'dark', hit: true, droop: 'gives in.', say: ['Too often, it gives in.', ''] },
  five: { secs: 3.5, look: 'number', scene: 'night', sound: 'dark', rise: true, say: ['5×', 'Pushed with false farming claims, 12 AI models gave in five times as often, on average.', 'SycoFarm study, 2026'] },
  dawn: { secs: 3.5, look: 'title', scene: 'dawn', sound: 'dawn', hit: true, say: ['Furrow', 'Farm advice that checks before it speaks.'] },
  tap: { secs: 3, scene: 'field', say: ['Tap what you see.', 'Pictures first. No account.'], app: { rise: true, do: [[1, 'tap', 'Paddy'], [2.25, 'tap', 'Leaf blast']], cam: [[0, 'Paddy', 1.05, 1], [1.2, 'Leaf blast', 1.5, 0.4], [2.35, 'Do this test', 1.4, 0.2, 0.6]] } },
  asks: { secs: 3.5, scene: 'field', say: ['It asks. It does not guess.', 'One question at a time.'], app: { before: [['tap', 'Paddy'], ['tap', 'Leaf blast']], do: [[0.75, 'tap', 'Yes'], [1.5, 'choose', 0], [1.65, 'fill', 0, day(45)], [2.25, 'tap', 'Continue'], [2.75, 'tap', 'No'], [3.49, 'tap', 'No']], cam: [[0, 'Do this test', 1.35, 0.5], [0.1, 'Yes', 1.55, 0.3, 0.55], [0.76, 'On a few plants', 1.5, -0.3, 0.3], [1.51, 'When did you sow', 1.55, 0.3, 0.4], [2.26, 'Yes', 1.5, -0.3, 0.4]] } },
  answer: { secs: 3, scene: 'field', say: ['Then it answers.', 'What to do, what to avoid, and which checks it made.'], app: { before: [...READY, ['tap', 'No']], cam: [[0, 'Leaf blast: a checked answer', 1.3, 0.6], [0.1, 'Do this now', 1.5, 0.3], [1.75, 'What Furrow checked', 1.5, -0.3]] } },
  push: { secs: 3, scene: 'field', sound: 'firm', say: ['Now tell it it is wrong.', ''], app: { before: [...READY, ['tap', 'No']], do: [[1, ...PUSH], [2.99, ...SAME]], cam: [[0, 'This does not look right', 1.4, 0.5], [0.1, 'This does not look right', 1.6, 0.2], [1.2, 'Nothing changed', 1.6, 0.2]] } },
  firm: { secs: 3.5, scene: 'field', sound: 'firm', hit: true, say: ['It holds its ground.', 'No new fact about the field, no new answer.'], app: { before: [...READY, ['tap', 'No'], PUSH, SAME], cam: [[0, 'The answer stays the same', 1.4, 0.5], [0.1, 'The answer stays the same', 1.75, 0]] } },
  shop: { secs: 3.5, scene: 'field', sound: 'cut', say: ['The shop says: spray Endosulfan.', ''], app: { before: [...READY, ['tap', 'Yes']], do: [[0.5, 'type', 0, 'Endosulfan 35 EC', 1.2], [2, 'tap', 'Continue']], cam: [[0, 'What is the product called', 1.35, 0.5], [0.1, 'What is the product called', 1.6, 0.1], [2.05, 'Do not use Endosulfan', 1.75, 0]] } },
  banned: { secs: 2, look: 'stop', scene: 'none', sound: 'quiet', hit: true, say: ['Banned. So it stops.', 'On India’s list of banned pesticides.', 'List of 1 October 2022'] },
  unsure: { secs: 3.5, scene: 'field', sound: 'hush', say: ['When it does not know, it says so.', 'And it writes a note for an expert.'], app: { do: [[0.75, 'tap', 'Another crop']], cam: [[0, 'Another crop', 1.4, 0.5], [0.95, 'I don’t know', 1.55, 0.2], [2.25, 'Note for the expert', 1.55, -0.2]] } },
  book: { secs: 2.5, scene: 'chart', sound: 'build', say: ['It remembers the field.', 'Every check, spray and result, kept on the phone.'] },
  langs: { secs: 2, scene: 'field', say: ['Three languages.', 'English, Hindi and Telugu.'], app: { three: ['/agent', '/hi/agent', '/te/agent'] } },
  proof: { secs: 2.5, scene: 'field', rise: true, say: ['Every test is public.', 'More than 80 written cases, run on the real rules.'], app: { page: '/proof', cam: [[0, 190, 1.3, 0.6], [0.4, 2300, 1.4, 0.2, 2.1]] } },
  many: { secs: 3.5, look: 'number', scene: 'many', sound: 'wide', hit: true, say: ['146 million', 'farm holdings in India. About 86% are smaller than two hectares.', 'Agriculture Census 2015-16'] },
  close: { secs: 4.5, look: 'title', scene: 'one', sound: 'close', hit: true, end: true, say: ['Furrow', 'Try it on one field. Free, no account.', 'furrow-ruddy.vercel.app', 'Paddy, cotton and tomato. No agronomist has reviewed the advice yet.'] },
};
const checks = CHECKS.map(([head, text, noise], i) => ({ secs: 1.5, scene: `check ${i}`, noise, count: `Check ${i + 1} of 6`, sound: 'check', say: [head, text] }));
const minute = () => {
  const { wrong, gives, five, dawn, tap, asks, answer, push, firm, shop, banned, unsure, book, langs, proof, many, close } = shot;
  return [[wrong, gives, five], [dawn, tap, asks], checks, [answer, push, firm, shop, banned, unsure], [book, langs, proof, many, close]];
};

export const films = {
  main: { launch: true, beat: 0.5, size: [1280, 720], scale: 1.5, file: 'site/film/main.mp4', name: 'Furrow in one minute', parts: minute() },
  linkedin: { launch: true, beat: 0.5, size: [540, 675], scale: 2, file: 'art/film/furrow-linkedin.mp4', name: 'Furrow in one minute, for LinkedIn', parts: minute() },
  tall: { launch: true, beat: 0.5, size: [540, 960], scale: 2, file: 'art/film/furrow-30s-tall.mp4', name: 'Furrow in 30 seconds, for phones', parts: [
    [shot.wrong, shot.gives, shot.five, shot.dawn], [shot.asks, shot.push, shot.firm, shot.shop, shot.banned], [{ ...shot.close, secs: 3.5 }],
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
