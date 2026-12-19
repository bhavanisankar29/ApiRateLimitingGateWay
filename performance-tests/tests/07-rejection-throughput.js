import { arrival, rate, settings } from '../config/config.js';
import { request } from '../utils/client.js';
export const options = settings({hot: arrival(rate, 'hot')}, false);
options.thresholds.rejected_requests = ['count>0'];
export function hot() { request(65002, 'hot', true); }
export { handleSummary } from '../utils/summary.js';
options.summaryTrendStats = ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'];

