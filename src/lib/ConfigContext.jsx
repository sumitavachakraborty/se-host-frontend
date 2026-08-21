// Every list and label the host UI used to hard-code now comes from
// GET /api/v1/config, which reads the app_configs table.
//
// No bundled fallback: if the API is unreachable the app says so rather than
// rendering invented numbers.

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getConfig } from './api.js';

const ConfigContext = createContext(null);

export function ConfigProvider({ children }) {
  const [config, setConfig] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getConfig()
      .then((data) => { if (!cancelled) setConfig(data); })
      .catch((err) => { if (!cancelled) setError(err); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const value = useMemo(() => {
    const get = (key, fallback) => {
      const found = config?.[key];
      return found === undefined || found === null ? fallback : found;
    };
    return { config, loading, error, get };
  }, [config, loading, error]);

  return <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>;
}

export function useConfig() {
  const ctx = useContext(ConfigContext);
  if (!ctx) throw new Error('useConfig must be used inside <ConfigProvider>');
  return ctx;
}

export function useConfigValue(key, emptyShape) {
  const { get } = useConfig();
  return get(key, emptyShape);
}
