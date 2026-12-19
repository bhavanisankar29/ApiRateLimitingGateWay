# API Rate Limiter

A Spring Cloud Gateway application that limits requests per client IP using a Redis-backed token bucket. It protects routes under `/api/**` and forwards allowed requests to a configurable backend.

## How it works

1. The gateway identifies the client by checking the first address in `X-Forwarded-For`, falling back to the remote IP address.
2. A Redis Lua script refills the client's bucket and consumes a token if one is available. These operations run atomically, so gateway instances connected to the same Redis server share the client's quota.
3. The script returns both the decision and the remaining token count. The gateway uses that count for the response headers without a second Redis lookup.
4. For an allowed request, the gateway strips the `/api` prefix and forwards the request. For example, `/api/test` becomes `/test` on the backend. An empty bucket produces `429 Too Many Requests` without contacting the backend.

The gateway trusts the first address in `X-Forwarded-For` when it passes validation. For deployments behind a proxy, configure the proxy to overwrite client-supplied forwarding headers and restrict direct access to the gateway.

## Run locally

Use Java 21 and the included Gradle Wrapper. The commands below use Docker for Redis and the Nginx mock backend. Run them from the repository root. If a compatible service is already running on either port, skip its startup command.

### 1. Start Redis

```sh
docker run -d --name api-rate-limiter-redis -p 127.0.0.1:6379:6379 redis:latest
```

### 2. Start the Nginx mock backend

The included [nginx.conf](nginx.conf) serves a fixed JSON response at `/test`. The following command works in PowerShell and Bash.

```sh
docker run -d --name api-rate-limiter-nginx -p 127.0.0.1:8081:80 -v "${PWD}/nginx.conf:/etc/nginx/nginx.conf:ro" nginx:alpine
```

For a simple routing check, you can run `python simpleServer.py` instead. Both backends use port `8081`, so run only one at a time.

### 3. Start the gateway

| Task | Windows PowerShell | macOS or Linux |
| --- | --- | --- |
| Run | `.\gradlew.bat bootRun` | `./gradlew bootRun` |
| Build | `.\gradlew.bat build` | `./gradlew build` |
| Run application tests | `.\gradlew.bat test` | `./gradlew test` |

### 4. Verify the request path

Open a second terminal and make a request through the gateway. Use `curl.exe` in Windows PowerShell.

```sh
curl -i http://localhost:8080/api/test
```

| Endpoint | Purpose |
| --- | --- |
| `GET http://localhost:8080/api/test` | Apply the rate limit and forward the request to the backend |
| `GET http://localhost:8081/test` | Check the backend directly, bypassing the gateway |
| `GET http://localhost:8080/gateway/health` | Check that the gateway responds |
| `GET http://localhost:8080/gateway/rate-limit/status` | Read the client's bucket capacity and available tokens without consuming a token |

## Rate limit behavior

A new bucket starts full. Each allowed request consumes one token. The gateway returns `X-RateLimit-Limit` and `X-RateLimit-Remaining` to describe the bucket capacity and balance at the time of the decision.

When the bucket is empty, the gateway returns HTTP `429` with a `Retry-After` header and a JSON body like this one.

```json
{
  "error": "Rate limit exceeded",
  "clientId": "127.0.0.1",
  "retryAfter": 1
}
```

**Redis failure behavior.** If a Redis operation throws a Jedis exception during a rate limit check, the gateway fails open and forwards the request without confirming the quota. The remaining-token header and failed status lookups fall back to the configured capacity.

## Configuration

The application uses Java 21, Spring Boot 3.2.0, Spring Cloud Gateway (Spring Cloud 2023.0.0), Jedis and Lombok. See [application.properties](src/main/resources/application.properties) for the gateway settings.

| Property | Default | Purpose |
| --- | --- | --- |
| `server.port` | `8080` | Gateway HTTP port |
| `rate-limiter.api-server-url` | `http://localhost:8081` | Backend for allowed requests |
| `rate-limiter.capacity` | `10` | Maximum tokens per client |
| `rate-limiter.refill-rate` | `1` | Tokens replenished per second |
| `rate-limiter.timeout` | `5000` | Reserved setting, currently unused |
| `spring.redis.host` | `localhost` | Custom Jedis pool host |
| `spring.redis.port` | `6379` | Custom Jedis pool port |
| `spring.redis.timeout` | `2000` | Jedis timeout in milliseconds |

The custom pool in [RedisProperties.java](src/main/java/com/application/apiratelimiter/config/RedisProperties.java) reads `spring.redis.*`. The `spring.data.redis.*` entries in `application.properties` do not configure that pool.

## Testing

The gateway was tested with **Grafana k6**. The suite covered connectivity, token bucket correctness, direct backend performance, gateway overhead, forwarding throughput, concurrent users, rejection throughput and mixed traffic.

For the full test setup, the reasons for switching from Python to Nginx, and the results before and after the Redis Lua optimization, see [Gateway-benchmark.pdf](/Gateway-benchmark.pdf).

For a quick manual check, run `bash quickTest.sh` with Redis, the backend and the gateway running. The script uses curl to send requests from a fixed client identity and displays the bucket status before and after the requests. Install jq for formatted JSON output.

## Contributing

Contributions are welcome.

1. Fork the repository.
2. Create a feature branch for your change.
3. Make the code or documentation update.
4. Run the relevant checks locally.
5. Open a pull request with a clear summary of the change.

For behavior changes, include the reason for the change and the impact on rate limiting or routing behavior.

## Author

[Bhavani Sankar Katta](https://github.com/bhavanisankar29)