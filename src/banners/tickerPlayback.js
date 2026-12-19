let tickerPaused = false;
const listeners = new Set();

export const getTickerPaused = () => tickerPaused;

export const setTickerPaused = (paused) => {
  tickerPaused = paused;
  listeners.forEach((listener) => listener(tickerPaused));
};

export const subscribeToTickerPlayback = (listener) => {
  listeners.add(listener);
  listener(tickerPaused);
  return () => listeners.delete(listener);
};
