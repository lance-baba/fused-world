const shapes = {
  pause: 'M8 5v14M16 5v14',
  play: 'M7 4l12 8-12 8Z',
  minus: 'M5 12h14',
  plus: 'M5 12h14M12 5v14',
  audio: 'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',
  on: 'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6m3-9q6 6 0 12',
  settings: 'M4 7h3m4 0h9M4 17h9m4 0h3M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m6 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  movie: 'M3 6h12v12H3zM15 10l6-4v12l-6-4Z',
  visit: 'M4 12l8 8 8-8M12 20V4M5 5l-2 2 2 2',
  hammer: 'M3 20l10-10M8 6l4-4 10 10-4 4zM4 21l10-10',
  space: 'M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M5 13q-9 9 8 1Q29 6 18 9',
  back: 'M19 12H4l7-7m-7 7 7 7',
}
export const icon = (id) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  shapes[id] +
  '"/></svg>'
