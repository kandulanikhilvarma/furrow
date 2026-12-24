// Writes docs/film-script.md, the text to read aloud over each film. Run: node art/film/script.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { fillIn, films, length } from './films.mjs';

const clock = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

export function script(n) {
  const out = ['# Film scripts', '', 'The films have no sound. Every word below is already on screen, so a voice-over is optional.', '', 'To add one, record each line inside its time, save it as `voice.wav`, then join it to the film:', '', '```', 'ffmpeg -i site/film/main.mp4 -i voice.wav -c:v copy -c:a aac -shortest main-voice.mp4', '```', '', 'This file is made from `art/film/films.mjs`. Change the words there, then run `node art/film/script.mjs`.'];
  for (const f of Object.values(films)) {
    let at = 0;
    out.push('', `## ${f.name}`, '', `\`${f.file}\`, ${Math.round(length(f))} seconds, ${f.size.map((v) => v * f.scale).join(' x ')}`, '', '| Time | Read aloud | Source shown |', '|---|---|---|');
    for (const { secs, say: [head, text, from] } of f.parts.flat()) {
      out.push(`| ${clock(at)} to ${clock(at + secs)} | **${fillIn(head, n)}** ${fillIn(text, n)} | ${from ? fillIn(from, n) : ''} |`);
      at += secs;
    }
  }
  return `${out.join('\n')}\n`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) writeFileSync('docs/film-script.md', script(JSON.parse(readFileSync('content/cases.json', 'utf8')).cases.length));
