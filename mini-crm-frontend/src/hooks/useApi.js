import { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../utils/api';

/** GET `url` on mount (and when it changes). Returns { data, error, loading, reload }. */
export function useApi(url) {
  const [state, setState] = useState({ data: null, error: '', loading: true, url });
  const [nonce, setNonce] = useState(0);

  // Reset to loading when the url changes (derived during render, not in an effect).
  if (state.url !== url) setState({ data: null, error: '', loading: true, url });

  useEffect(() => {
    let cancelled = false;
    api
      .get(url)
      .then((res) => !cancelled && setState({ data: res.data, error: '', loading: false, url }))
      .catch((err) => !cancelled && setState({ data: null, error: errorMessage(err), loading: false, url }));
    return () => {
      cancelled = true;
    };
  }, [url, nonce]);

  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: '' }));
    setNonce((n) => n + 1);
  }, []);

  return { data: state.data, error: state.error, loading: state.loading, reload };
}
