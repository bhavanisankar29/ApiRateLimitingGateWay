import { arrival, rate, settings } from '../config/config.js';
import { request, nextClient } from '../utils/client.js';
if (rate < 2) throw Error('Mixed traffic needs at least 2 RPS');
const hotRate = Math.max(1, Math.round(rate * 0.2));
export const options = settings({
  normal: arrival(rate - hotRate, 'normal'),
  hot: arrival(hotRate, 'hot'),
});
options.thresholds['accepted_latency{group_name:normal}'] = ['p(95)<50','p(99)<100'];
options.thresholds['unexpected_error_rate{group_name:normal}'] = ['rate<0.001'];
options.thresholds.incorrect_rejections = ['count==0'];
options.thresholds.rejected_requests = ['count>0'];
export function normal() { request(nextClient()); }
export function hot() { request(65003, 'hot', true); }
export { handleSummary } from '../utils/summary.js';
options.summaryTrendStats = ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'];

