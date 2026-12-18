import type { FocusItem } from '@fluenture/content-schema';

interface IntroIdeaPageProps {
  text: string;
  items: FocusItem[];
  lang: string;
  accentClass: string;
}

/** Page 1: the problem the lesson solves, and each focus item with its short meaning. */
export function IntroIdeaPage({ text, items, lang, accentClass }: IntroIdeaPageProps) {
  return (
    <div className="flex flex-col gap-5">
      <p className="m-0 text-base leading-[23px] font-semibold">{text}</p>
      <ul className="m-0 list-none overflow-hidden rounded-[20px] border-2 border-b-4 border-border bg-surface p-0">
        {items.map((item, index) => (
          <li
            key={item.id}
            className={`flex items-center gap-3.5 px-4 py-3.5 ${index > 0 ? 'border-t-2 border-divider' : ''}`}
          >
            <span
              lang={lang}
              className={`w-20 flex-none text-2xl leading-7 font-black break-words ${accentClass}`}
            >
              {item.text}
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[17px] leading-[22px] font-black">{item.meaning}</span>
              {item.hint ? (
                <span className="text-sm leading-[19px] text-muted">{item.hint}</span>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
