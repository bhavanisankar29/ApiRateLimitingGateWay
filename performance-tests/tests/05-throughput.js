import { arrival, rate, settings } from '../config/config.js';
import { nextClient, request } from '../utils/client.js';
export const options = settings({forward: arrival(rate, 'forward')});
options.thresholds.incorrect_rejections = ['count==0'];
export function forward() { request(nextClient()); }
export { handleSummary } from '../utils/summary.js';
options.summaryTrendStats = ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'];

