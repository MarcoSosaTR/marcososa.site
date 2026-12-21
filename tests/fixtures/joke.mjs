export function spanishJoke(overrides = {}) {
  return {
    error: false,
    lang: 'es',
    type: 'single',
    joke: '  Chiste del día  ',
    safe: true,
    flags: { nsfw: false, religious: false, political: false, racist: false, sexist: false, explicit: false },
    ...overrides,
  };
}
