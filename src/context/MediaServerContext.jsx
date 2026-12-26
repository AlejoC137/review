import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  discoverMediaServer,
  getMediaServerState,
  subscribeMediaServer,
  resolveMediaUrl,
  resolveMediaThumbUrl,
  resolveFileUrl
} from '../services/mediaServerService';

const MediaServerContext = createContext({
  baseUrl: '',
  online: false,
  source: 'none',
  config: null,
  health: null,
  refresh: async () => {},
  resolveMediaUrl,
  resolveMediaThumbUrl,
  resolveFileUrl
});

export function MediaServerProvider({ children }) {
  const [state, setState] = useState(() => getMediaServerState());

  const refresh = useCallback(async (force = true) => {
    return discoverMediaServer({ force });
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeMediaServer(setState);
    discoverMediaServer({ force: false });
    const interval = setInterval(() => {
      discoverMediaServer({ force: true });
    }, 120000);
    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, []);

  return (
    <MediaServerContext.Provider
      value={{
        ...state,
        refresh,
        resolveMediaUrl,
        resolveMediaThumbUrl,
        resolveFileUrl
      }}
    >
      {children}
    </MediaServerContext.Provider>
  );
}

export function useMediaServer() {
  return useContext(MediaServerContext);
}
