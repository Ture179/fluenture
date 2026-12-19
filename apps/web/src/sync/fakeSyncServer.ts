import { ApiError } from '../account/http';
import type { AnswerEvent } from '../storage/eventStore';
import type { SyncApi } from './syncOnce';

/** In-memory stand-in for the sync API, with the same rules (ADR 0011). Test only. */
export function createFakeSyncServer() {
  const rows: { seq: number; account: string; event: AnswerEvent }[] = [];
  let seq = 0;
  let offline = false;
  let invalidIds = new Set<string>();

  const apiFor = (account: string, pageSize = 500): SyncApi => ({
    push(events) {
      if (offline) return Promise.reject(new ApiError('offline'));
      const accepted: string[] = [];
      const rejected: string[] = [];
      for (const event of events) {
        if (invalidIds.has(event.id)) {
          rejected.push(event.id);
          continue;
        }
        if (!rows.some((row) => row.account === account && row.event.id === event.id)) {
          rows.push({ seq: (seq += 1), account, event: { ...event } });
        }
        accepted.push(event.id);
      }
      return Promise.resolve({ accepted, rejected });
    },
    pull(after) {
      if (offline) return Promise.reject(new ApiError('offline'));
      const mine = rows.filter((row) => row.account === account && row.seq > after);
      const page = mine.slice(0, pageSize);
      return Promise.resolve({
        events: page.map((row) => ({ ...row.event })),
        cursor: page.at(-1)?.seq ?? after,
        more: mine.length > pageSize,
      });
    },
  });

  return {
    apiFor,
    eventsOf: (account: string) =>
      rows.filter((row) => row.account === account).map((row) => row.event),
    setOffline(value: boolean) {
      offline = value;
    },
    rejectIds(ids: string[]) {
      invalidIds = new Set(ids);
    },
  };
}
