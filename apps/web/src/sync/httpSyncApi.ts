import { apiGet, apiPost } from '../account/http';
import type { AnswerEvent } from '../storage/eventStore';
import type { SyncApi } from './syncOnce';

interface PullResponse {
  events: { seq: number; event: AnswerEvent }[];
  cursor: number;
  more: boolean;
}

export const httpSyncApi: SyncApi = {
  async push(events) {
    const response = await apiPost<{ accepted: string[]; rejected: string[] }>('/api/sync/events', {
      events,
    });
    return response ?? { accepted: [], rejected: [] };
  },
  async pull(after) {
    const response = await apiGet<PullResponse>(
      `/api/sync/events?after=${String(after)}&limit=500`,
    );
    return {
      events: response.events.map((row) => row.event),
      cursor: response.cursor,
      more: response.more,
    };
  },
};
