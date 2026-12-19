export function handleSummary(data) {
  const lines = ['\nMetric values (latencies in ms)'];
  let failed = false;
  for (const [name, metric] of Object.entries(data.metrics).sort()) {
    const values = Object.entries(metric.values).map(([k,v]) =>
      k + '=' + (typeof v === 'number' ? +v.toFixed(5) : v)).join(' ');
    lines.push(name + '  ' + values);
    for (const [rule, result] of Object.entries(metric.thresholds || {})) {
      lines.push('  ' + (result.ok ? 'PASS ' : 'FAIL ') + rule);
      if (!result.ok) failed = true;
    }
  }
  const out = { stdout: lines.join('\n') + '\n' };
  if (__ENV.RESULT_FILE) out[__ENV.RESULT_FILE] = JSON.stringify({
    failed, workload: {rate: __ENV.TARGET_RPS, duration: __ENV.DURATION,
      users: __ENV.USERS, clients: __ENV.CLIENTS}, ...data
  }, null, 2);
  return out;
}

