import { createContext } from 'react';

/**
 * Heading level of the intro's section labels. The lesson intro shows one page under the
 * screen title (h2); the notes view nests them one level deeper, under each item (h3).
 */
export const SectionLevelContext = createContext<2 | 3>(2);
