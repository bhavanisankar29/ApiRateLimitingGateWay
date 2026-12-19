import { sleep } from 'k6';
import exec from 'k6/execution';
import { users, settings, duration } from '../config/config.js';
import { request } from '../utils/client.js';
export const options = settings({active: {
  executor: 'constant-vus', vus: users, duration, gracefulStop: '6s',
}}, true, false);
options.thresholds.incorrect_rejections = ['count==0'];
export default function () {
  if (__ITER === 0) sleep(Math.random());
  const start = Date.now();
  request(exec.vu.idInTest - 1);
  sleep(Math.max(0, 1.1 - (Date.now() - start) / 1000));
}
export { handleSummary } from '../utils/summary.js';
options.summaryTrendStats = ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'];

