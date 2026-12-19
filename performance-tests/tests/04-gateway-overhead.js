import { arrival, rate, settings, duration } from '../config/config.js';
import { direct, nextClient, request } from '../utils/client.js';
if (!/^\d+[sm]$/.test(duration)) throw Error('Use whole seconds or minutes');
const seconds = parseInt(duration) * (duration.endsWith('m') ? 60 : 1);
export const options = settings({
  backend: arrival(rate, 'baseline'),
  gateway: arrival(rate, 'proxy', (seconds + 5) + 's'),
});
options.thresholds.backend_latency = ['p(95)<50', 'p(99)<100'];
export function baseline() { direct(); }
export function proxy() { request(nextClient()); }
export { handleSummary } from '../utils/summary.js';
options.summaryTrendStats = ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'];

