export const fetchJson = async (url, { signal, errorMessage = 'Request failed' } = {}) => {
  let response;
  try {
    response = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new Error(`${errorMessage}: network error. Check your connection and try again.`, {
      cause: error,
    });
  }

  if (!response.ok) {
    throw new Error(`${errorMessage} (HTTP ${response.status}).`);
  }

  return response.json();
};
