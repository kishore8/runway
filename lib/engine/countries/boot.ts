// The country content the engine starts with. On the server and in tests: every country, so
// nothing ever waits. The browser build swaps this file for boot-client.ts (next.config.ts), which
// starts with India only and loads the rest on demand.
export { FOREIGN as BOOT } from './foreign.ts';
