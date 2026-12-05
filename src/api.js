import axios from 'axios';

const rawBaseUrl = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'
).replace(/\/+$/, '');

export const API_BASE_URL = rawBaseUrl.endsWith('/api')
  ? rawBaseUrl
  : `${rawBaseUrl}/api`;

/**
 * Build a protocol-safe WebSocket URL (`wss://` on HTTPS, `ws://` on local HTTP)
 * for the Live Race Replay stream.
 */
export function getReplayWebSocketUrl(paramsObj = {}) {
  const wsBase = API_BASE_URL.replace(/^https:\/\//i, 'wss://').replace(
    /^http:\/\//i,
    'ws://'
  );
  const qs = new URLSearchParams(paramsObj).toString();
  return `${wsBase}/race-replay/stream?${qs}`;
}

const httpClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45000,
});

export const api = {
  getTelemetry: async (year, event, session, drivers = [], lap = null) => {
    try {
      const params = { year, event, session };
      if (drivers.length > 0) {
        params.drivers = drivers.join(',');
      }
      if (lap !== null && lap !== '' && lap !== 'fastest') {
        params.lap = lap;
      }
      const response = await httpClient.get('/telemetry', { params });
      return response.data;
    } catch (error) {
      console.error('Failed to fetch telemetry:', error);
      return null;
    }
  },

  getDrivers: async (year, event, session) => {
    try {
      const response = await httpClient.get('/drivers', {
        params: { year, event, session },
      });
      return response.data;
    } catch (error) {
      console.error('Failed to fetch drivers:', error);
      return [];
    }
  },

  getLaps: async (year, event, session) => {
    try {
      const response = await httpClient.get('/laps', {
        params: { year, event, session },
      });
      return response.data;
    } catch (error) {
      console.error('Failed to fetch laps:', error);
      return { total_laps: 0 };
    }
  },

  getStandings: async (year) => {
    try {
      const response = await httpClient.get('/standings', {
        params: { year },
      });
      return response.data;
    } catch (error) {
      console.error('Failed to fetch standings:', error);
      return [];
    }
  },

  getSchedule: async (year) => {
    try {
      const response = await httpClient.get('/schedule', {
        params: { year },
      });
      return response.data;
    } catch (error) {
      console.error('Failed to fetch schedule:', error);
      return [];
    }
  },

  chat: async (question, session_id, user = 'Guest') => {
    try {
      const response = await httpClient.post('/chat', {
        question,
        session_id,
        user,
      });
      return response.data;
    } catch (error) {
      const status = error?.response?.status;
      const detail = error?.response?.data?.detail;
      if (status === 429) {
        return {
          text: detail || 'Rate limit reached. Please wait a moment before sending another query.',
        };
      }
      console.error('Failed to fetch chat response:', error);
      return { text: detail || 'Error communicating with the Pit Wall AI Engineer.' };
    }
  },

  chatStream: async (question, session_id, onEvent, user = 'Guest') => {
    try {
      const response = await fetch(`${API_BASE_URL}/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, session_id, user }),
      });

      if (!response.ok || !response.body) {
        let errMessage = `Request failed (HTTP ${response.status}).`;
        try {
          const errJson = await response.json();
          if (errJson?.detail) {
            errMessage =
              typeof errJson.detail === 'string'
                ? errJson.detail
                : 'Question must be between 2 and 500 characters.';
          }
        } catch {
          // Ignore non-JSON error body
        }
        if (onEvent) {
          onEvent({ type: 'error', message: errMessage });
        }
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const parts = buffer.split('\n\n');
        buffer = parts.pop() || '';

        for (const block of parts) {
          const line = block.split('\n').find((l) => l.startsWith('data: '));
          if (!line) continue;
          try {
            const payload = JSON.parse(line.slice(6));
            if (onEvent) onEvent(payload);
          } catch (err) {
            console.error('Failed to parse SSE event:', err);
          }
        }
      }
    } catch (error) {
      console.error('Chat stream failed:', error);
      if (onEvent) {
        onEvent({
          type: 'error',
          message: 'Error communicating with the Pit Wall AI Engineer.',
        });
      }
    }
  },

  deleteChatSession: async (sessionId) => {
    if (!sessionId) return;
    try {
      await httpClient.delete(`/chat/session/${encodeURIComponent(sessionId)}`);
    } catch (error) {
      console.warn('Could not purge remote chat session:', error);
    }
  },

  getWeather: async (year, event, session) => {
    try {
      const response = await httpClient.get('/weather', {
        params: { year, event, session },
      });
      return response.data;
    } catch (error) {
      console.error('Failed to fetch weather:', error);
      return [];
    }
  },

  getPitStops: async (year, event, session) => {
    try {
      const response = await httpClient.get('/pit-stops', {
        params: { year, event, session },
      });
      return response.data;
    } catch (error) {
      console.error('Failed to fetch pit stops:', error);
      return [];
    }
  },

  getRaceControl: async (year, event, session) => {
    try {
      const response = await httpClient.get('/race-control', {
        params: { year, event, session },
      });
      return response.data;
    } catch (error) {
      console.error('Failed to fetch race control messages:', error);
      return [];
    }
  },

  getTireDegradation: async (year, event, session) => {
    try {
      const response = await httpClient.get('/tire-degradation', {
        params: { year, event, session },
      });
      return response.data;
    } catch (error) {
      console.error('Failed to fetch tire degradation:', error);
      return [];
    }
  },

  getConstructorStandings: async (year) => {
    try {
      const response = await httpClient.get('/constructor-standings', {
        params: { year },
      });
      return response.data;
    } catch (error) {
      console.error('Failed to fetch constructor standings:', error);
      return [];
    }
  },

  getQualifying: async (year, event) => {
    try {
      const response = await httpClient.get('/qualifying', {
        params: { year, event },
      });
      return response.data;
    } catch (error) {
      console.error('Failed to fetch qualifying:', error);
      return [];
    }
  },

  getSectorTimes: async (year, event, session) => {
    try {
      const response = await httpClient.get('/sector-times', {
        params: { year, event, session },
      });
      return response.data;
    } catch (error) {
      console.error('Failed to fetch sector times:', error);
      return [];
    }
  },

  getTrackLayout: async (year, event, session) => {
    try {
      const response = await httpClient.get('/race-replay/track', {
        params: { year, event, session },
      });
      return response.data;
    } catch (error) {
      console.error('Failed to fetch track layout:', error);
      return null;
    }
  },

  getReplayPositions: async (year, event, session) => {
    try {
      const response = await httpClient.get('/race-replay/positions', {
        params: { year, event, session },
      });
      return response.data;
    } catch (error) {
      console.error('Failed to fetch replay positions:', error);
      return [];
    }
  },
};
