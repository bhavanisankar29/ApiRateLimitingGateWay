import { arrival, rate, settings } from '../config/config.js';
import { direct } from '../utils/client.js';
export const options = settings({baseline: arrival(rate, 'baseline')}, false);
options.thresholds.backend_latency = ['p(95)<50', 'p(99)<100'];
export function baseline() { direct(); }
export { handleSummary } from '../utils/summary.js';
options.summaryTrendStats = ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'];

