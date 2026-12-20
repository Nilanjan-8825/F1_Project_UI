import axios from 'axios';
import { getFirebaseIdToken } from './lib/firebaseAuth';

const rawBaseUrl = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'
).replace(/\/+$/, '');

export const API_BASE_URL = rawBaseUrl.endsWith('/api')
  ? rawBaseUrl
  : `${rawBaseUrl}/api`;

/**
 * Build a protocol-safe WebSocket URL (`wss://` on HTTPS, `ws://` on local HTTP)
 * for the Live Race Replay stream. Auth token is sent as the first WS message
 * rather than in the URL query string so tokens never appear in server access logs.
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
  // Cold FastF1 20-car telemetry loads on Cloud Run can take 25-60s on first fetch
  timeout: 120000,
});

httpClient.interceptors.request.use(async (config) => {
  const token = await getFirebaseIdToken(false);
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config;
    const status = error?.response?.status;
    if (!config || config._retried) {
      return Promise.reject(error);
    }

    // Refresh Firebase ID token automatically once if expired (401)
    if (status === 401) {
      config._retried = true;
      const fresh = await getFirebaseIdToken(true);
      if (fresh) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${fresh}`;
        return httpClient(config);
      }
    }

    // Retry once on transient Cloud Run cold-start 502/503/504
    if (config.method === 'get' && (status === 502 || status === 503 || status === 504)) {
      config._retried = true;
      await new Promise((r) => setTimeout(r, 1200));
      return httpClient(config);
    }

    return Promise.reject(error);
  }
);

export const api = {
  getMe: async () => {
    try {
      const response = await httpClient.get('/auth/me');
      return { ok: true, profile: response.data };
    } catch (error) {
      return {
        ok: false,
        status: error?.response?.status || 0,
        detail:
          error?.response?.data?.detail ||
          'Could not verify session with F1 Telemetry Backend.',
      };
    }
  },

  getProfile: async () => {
    try {
      const response = await httpClient.get('/profile');
      return { ok: true, profile: response.data };
    } catch (error) {
      return {
        ok: false,
        detail:
          error?.response?.data?.detail || 'Could not load user profile.',
      };
    }
  },

  updateProfile: async (payload) => {
    try {
      const response = await httpClient.put('/profile', payload);
      return { ok: true, profile: response.data };
    } catch (error) {
      const rawDetail = error?.response?.data?.detail;
      let msg = 'Could not save user profile. Please verify your inputs.';
      if (typeof rawDetail === 'string') {
        msg = rawDetail;
      } else if (Array.isArray(rawDetail) && rawDetail.length > 0) {
        msg = rawDetail[0]?.msg || msg;
      }
      return { ok: false, detail: msg };
    }
  },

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

  chat: async (question, session_id, user = 'Guest', context = {}) => {
    try {
      const response = await httpClient.post('/chat', {
        question,
        session_id,
        user,
        ...context,
      });
      return response.data;
    } catch (error) {
      const status = error?.response?.status;
      const detail = error?.response?.data?.detail;
      if (status === 429 || status === 403 || status === 401) {
        return {
          text:
            detail ||
            'Velocity request quota or authentication limit reached. Please retry shortly.',
        };
      }
      console.error('Failed to fetch chat response:', error);
      return { text: detail || 'Error communicating with Velocity.' };
    }
  },

  chatStream: async (question, session_id, onEvent, user = 'Guest', context = {}) => {
    try {
      const token = await getFirebaseIdToken(false);
      const headers = { 'Content-Type': 'application/json' };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetch(`${API_BASE_URL}/chat/stream`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ question, session_id, user, ...context }),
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
      console.error('Velocity stream failed:', error);
      if (onEvent) {
        onEvent({
          type: 'error',
          message: 'Error communicating with Velocity.',
        });
      }
    }
  },

  getChatSessions: async (limit = 25) => {
    try {
      const response = await httpClient.get('/chat/sessions', {
        params: { limit },
      });
      return Array.isArray(response.data?.sessions) ? response.data.sessions : [];
    } catch (error) {
      console.warn('Could not load remote chat sessions:', error);
      return [];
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
