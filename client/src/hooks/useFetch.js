import { useCallback, useEffect, useState } from 'react';

/** Runs an async data loader and exposes loading / error / refresh state. */
export function useFetch(loader, dependencies = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let active = true;
    setState((current) => ({ ...current, loading: true, error: null }));
    Promise.resolve()
      .then(loader)
      .then((data) => { if (active) setState({ data, loading: false, error: null }); })
      .catch((error) => { if (active) setState({ data: null, loading: false, error }); });
    return () => { active = false; };
  }, [...dependencies, nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  const refresh = useCallback(() => setNonce((value) => value + 1), []);
  return { ...state, refresh };
}
