const listeners = new Set();
const consoleMethods = ['log', 'warn', 'error'];
let restoreConsole;

const pages = {
  '/': 'Home', '/home': 'Home', '/mycv': 'My CV', '/calendar': 'Calendar',
  '/taskmanage': 'Tasks', '/taskedit': 'Task', '/cyclopediamanage': 'Cyclopedia',
  '/cyclopediaedit': 'Cyclopedia', '/howtomanage': 'HOWTOs', '/howtoedit': 'HOWTO',
  '/webresourcemanage': 'Web resources', '/peoplescorecard': 'People scorecard',
  '/candidatemanage': 'Candidates', '/dutchlanguage': 'Dutch language',
  '/dutchlanguagebook': 'Mijn Boek', '/transcription': 'Audio intelligence',
  '/networking': 'Wireshark',
  '/iam/manage': 'IAM management', '/hunt': 'Candidate hunt', '/search': 'Search',
  '/screen': 'Search', '/dhkeyexchange': 'Key exchange', '/swagger': 'API documentation',
};

const apiNames = new Map([
  ['calendar', 'Calendar'], ['tasks', 'Tasks'], ['cyclopedia', 'Cyclopedia'],
  ['howto', 'HOWTO'], ['role_detail', 'Role details'], ['iam', 'IAM'],
  ['expertise', 'Expertise'], ['homepage', 'Homepage'], ['pcap', 'PCAP'],
]);

const knownErrors = new Map([
  ['Unable to load upcoming events:', 'Unable to load upcoming events. Check your connection and retry.'],
  ['Unable to load upcoming tasks:', 'Unable to load upcoming tasks. Check your connection and retry.'],
  ['Unable to load calendar events:', 'Unable to load calendar events. Check your connection and retry.'],
  ['Unable to load calendar tasks:', 'Unable to load calendar tasks. Check your connection and retry.'],
  ['Unable to save calendar event:', 'Unable to save the calendar event. Retry the action.'],
  ['Unable to update calendar event:', 'Unable to update the calendar event. Retry the action.'],
  ['Unable to delete calendar event:', 'Unable to delete the calendar event. Retry the action.'],
  ['Failed to load tasks:', 'Unable to load tasks. Check your connection and retry.'],
  ['Failed to create task:', 'Unable to create the task. Retry the action.'],
  ['Failed to load featured Cyclopedia records:', 'Unable to load featured Cyclopedia records. Check your connection and retry.'],
  ['Error fetching CV data:', 'Unable to load CV data. Check your connection and retry.'],
  ['Failed to delete role detail:', 'Unable to delete the role detail. Retry the action.'],
]);

function currentPage() {
  const path = window.location.pathname.toLowerCase();
  return pages[path] || pages[`/${path.split('/')[1]}`] || 'Other page';
}

function publish(entry) {
  const event = { ...entry, time: Date.now(), page: currentPage() };
  const recipients = [...listeners];
  Promise.resolve().then(() => {
    recipients.forEach((listener) => {
      if (listeners.has(listener)) listener(event);
    });
  });
}

function installConsoleCapture() {
  const originals = {};
  const wrappers = {};
  consoleMethods.forEach((type) => {
    originals[type] = console[type];
    wrappers[type] = (...args) => {
      publish({
        type,
        message: type === 'error'
          ? knownErrors.get(args[0]) || 'Application error. Retry the action; check developer tools for details.'
          : type === 'warn'
            ? 'Application warning. Check developer tools for details.'
            : 'Application log recorded.',
      });
      originals[type].apply(console, args);
    };
    console[type] = wrappers[type];
  });
  const onError = () => publish({ type: 'error', message: 'Unexpected application error. Reload the page and retry.' });
  const onRejection = () => publish({ type: 'error', message: 'An asynchronous operation failed. Retry the action.' });
  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);
  return () => {
    consoleMethods.forEach((type) => {
      if (console[type] === wrappers[type]) console[type] = originals[type];
    });
    window.removeEventListener('error', onError);
    window.removeEventListener('unhandledrejection', onRejection);
  };
}

export function subscribe(listener) {
  listeners.add(listener);
  if (listeners.size === 1) restoreConsole = installConsoleCapture();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && restoreConsole) {
      restoreConsole();
      restoreConsole = undefined;
    }
  };
}

export function recordApiResult(config, status, duration) {
  if (!listeners.size) return;
  const match = /^(?:https:\/\/besterdev-api-13a0246c9cf2\.herokuapp\.com)?\/api\/v1\/([a-z_]+)(?:[/?#]|$)/i.exec(config.url || '');
  const name = match ? apiNames.get(match[1].toLowerCase()) : undefined;
  const method = (config.method || '').toUpperCase();
  const safeMethod = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(method) ? method : 'REQUEST';
  const safeStatus = Number.isInteger(status) && status >= 100 && status <= 599 ? status : null;
  const safeDuration = Number.isFinite(duration) ? Math.max(0, Math.round(duration)) : null;
  const result = safeStatus ? `HTTP ${safeStatus}` : 'No response';
  const action = !safeStatus ? ' Check your connection and retry.'
    : safeStatus >= 500 ? ' Retry later; the service returned an error.'
      : safeStatus === 401 || safeStatus === 403 ? ' Check your sign-in and permissions.'
        : safeStatus >= 400 ? ' Check the request and retry.' : '';
  publish({
    type: !safeStatus || safeStatus >= 400 ? 'error' : 'log',
    kind: 'api',
    receivedResponse: safeStatus !== null,
    message: `${name || 'Backend'} ${safeMethod}: ${result}${safeDuration !== null ? ` (${safeDuration} ms)` : ''}.${action}`,
  });
}
