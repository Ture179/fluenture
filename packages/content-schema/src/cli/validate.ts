// Validates every lesson under a content directory. Usage: node src/cli/validate.ts <content-dir>
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

import { validateContent, type ContentFile } from '../validate.ts';

function readJsonFiles(root: string): ContentFile[] {
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .map((entry) => {
      const absolute = join(entry.parentPath, entry.name);
      return {
        file: relative(root, absolute).split(sep).join('/'),
        text: readFileSync(absolute, 'utf8'),
      };
    })
    .sort((a, b) => a.file.localeCompare(b.file));
}

const root = resolve(process.argv[2] ?? 'content');
const files = readJsonFiles(root);

if (files.length === 0) {
  console.error(`No content files found in ${root}`);
  process.exit(1);
}

const { lessons, sections, situations, issues } = validateContent(files);

if (issues.length > 0) {
  console.error(`Content validation failed with ${String(issues.length)} issue(s):\n`);
  for (const { file, path, message } of issues) {
    console.error(`  ${file}${path ? ` (${path})` : ''}: ${message}`);
  }
  process.exit(1);
}

const exercises = lessons.reduce((total, lesson) => total + lesson.exercises.length, 0);
console.log(
  `Content OK: ${String(sections.length)} section(s), ${String(lessons.length)} lesson(s), ${String(situations.length)} situation(s), ${String(exercises)} exercise(s) in ${String(files.length)} file(s).`,
);
