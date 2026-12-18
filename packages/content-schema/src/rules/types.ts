/** A problem found in a content file. `path` points inside the JSON, e.g. "exercises.3.answer". */
export interface ContentIssue {
  file: string;
  path: string;
  message: string;
}

export function issue(file: string, path: (string | number)[], message: string): ContentIssue {
  return { file, path: path.join('.'), message };
}
