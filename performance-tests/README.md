# Gateway performance tests

Run from this directory in PowerShell with k6 on PATH (verified with k6 2.4.0).
Use the local gateway on 8080, Python backend on 8081 and a dedicated test Redis.
The scripts assume capacity 10 and refill 1/s. They exercise /api/test and /test.
The gateway stores two persistent keys per simulated IP. No script clears Redis.
Keep test runs separate and wait at least 12 seconds between runs for refill.

## Start here

    .\run-tests.ps1 -Test 1
    .\run-tests.ps1 -Test 2

1. Smoke checks health, forwarded path, direct access, client identity and token consumption.
2. Correctness sends 15 sequential requests, checks isolation and refill, then sends
   a parallel batch of 20 on another bucket. A burst lasting 1s or more fails
   the timing check and is inconclusive. Treat refill-boundary failures as reasons
   to inspect timing. BASE_ID defaults to a random block above 60999. For exact
   timing use three previously unused adjacent identities, e.g.

       k6 run -e BASE_ID=64000 -e BURST=50 tests/02-correctness.js

   A previously used full bucket can still have a partially elapsed refill interval.
   Inspect console counts and gateway logs for 500s. Earlier simultaneous requests
   produced intermittent 500s even though the k6 validation batch passed.
   Successful responses above quota count as observed violations. Other failures
   may mask admissions. A 500 is always an unexpected error.

## Find capacity

Run one command at a time. These are example discovery loads. Check baseline
results before increasing them. Each step is an independent fixed-load run with
a 12s pause between steps. The runner stops on k6 failure. Warm up first and
exclude warm-up from published numbers.

    .\run-tests.ps1 -Test 3 -Rates 5,10,25,50 -Duration 30s
    .\run-tests.ps1 -Test 4 -Rates 10 -Duration 30s
    .\run-tests.ps1 -Test 5 -Rates 10,25,50 -Duration 30s
    .\run-tests.ps1 -Test 6 -Users 5,10,25 -Duration 30s
    .\run-tests.ps1 -Test 7 -Rates 10,25,50 -Duration 30s
    .\run-tests.ps1 -Test 8 -Rates 10,25,50 -Duration 30s

3. Direct backend baseline. The single-threaded mock may set the end-to-end limit.
4. Overhead runs direct and gateway phases at equal RPS with a 5s gap.
   Subtract backend_latency from accepted_latency at matching percentiles.
   The difference estimates combined proxy and limiter overhead. Aggregate rates
   include both phases and the gap. Use test 5 for forwarded RPS.
5. Successful throughput rotates through twice the requested RPS in IPs by
   default. All 429s here are unexpected. Narrow the interval between the last
   passing step and first failing step and repeat the candidate for 10 minutes.
6. One stable IP per active VU, staggered starts, target 1.1s between request
   starts. Report achieved accepted_requests rate with VUs. Slow responses
   reduce this rate. VUs are simulated clients, not simultaneous in-flight requests.
7. One shared IP. Expect an initial burst and periodic admissions plus 429s.
8. Around 80% normal clients and 20% shared-IP traffic. Use enough time and
   RPS to exhaust the shared bucket. Both 7 and 8 require observed 429s.
   Expected 429s count separately. Only test 2 verifies exact burst quotas.

Example validation at a candidate rate of 25 RPS, with optional HTML export

    .\run-tests.ps1 -Test 5 -Rates 25 -Duration 10m -Dashboard

## Interpret results

The runner writes timestamped JSON to results/ even on threshold failures.
Short runs may have too few samples for HTML. Direct k6 runs print summaries
and accept -e RESULT_FILE=results/custom.json. Override GATEWAY_URL,
BACKEND_URL or CLIENTS through environment variables. Use only an isolated
test environment that trusts the simulated X-Forwarded-For identities.

- Inspect accepted_requests and rejected_requests counts and rates separately.
  Their sum estimates completed gateway responses per second on tests 5-8.
  Check unexpected_errors, header_validation_failures and status logs first.
  The custom unexpected_error_rate accounts for scenario-specific 429 handling.
- Thresholds for forwarded latency are p95 below 50 ms and p99 below 100 ms.
  Arrival-rate tests require zero dropped iterations. Require unexpected errors
  below 0.1%. Check load generator CPU and adjust -MaxVUs (default 100 per
  arrival scenario) if the generator cannot deliver the target.
- Check Redis health and gateway logs throughout. The application admits
  traffic on Redis errors. k6 alone cannot detect every fail-open event.
  Discard affected runs. Report machine specs, duration, workload and backend
  with repeatable results. Short validation samples are not capacity figures.

