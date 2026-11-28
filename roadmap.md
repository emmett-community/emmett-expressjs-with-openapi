# Roadmap

Work planned for this library. All changes must be backward compatible.

Legend: Done, Partial, Open, Not verified.

| Item | Status | Evidence and note |
|---|---|---|
| Map concurrency errors to 409 or 412 | Done (0.9.0) | The default error mapping reads `status`, `statusCode` and `errorCode`. An `ExpectedVersionConflictError` (matched by name, 412) answers Problem Details with `code` `VERSION_CONFLICT` and a detail that does not name the stream or versions (`test/unit/problemDetailsMiddleware.unit.spec.ts`). An ETag mismatch answers 412 (`test/e2e/optimisticConcurrency.e2e.spec.ts`) |
| Correct the conditional request header handling | Done (0.9.0) | `getETagFromIfNoneMatch` reads `if-none-match` and still accepts the old `if-not-match`. `getETagFromIfNotMatch` is a deprecated alias and now throws `MISSING_IF_NOT_MATCH_HEADER` when the header is missing, instead of `MISSING_IF_MATCH_HEADER` |
| Move `supertest` out of runtime dependencies | Done (0.9.0) | The test helpers are no longer exported: use the ones of `@event-driven-io/emmett-expressjs` (version of `@event-driven-io/emmett`) in `devDependencies`, with `lazyApplication` for the asynchronous `getApplication`. This package no longer depends on `supertest` |
| Send a `Cache-Control` header on every response | Done (0.10.0) | The `cacheControl` option of `getApplication` sets the header before any route runs, so it is on the responses of the `apis` routes, of the OpenAPI validator and of the Problem Details middleware, and a route that sets its own value keeps it (`test/integration/cacheControl.int.spec.ts`). A service behind a gateway that adds `private` to authenticated responses and may cache a `public` one needs it to state `private, no-store` itself |
| Cache the authentication middleware | Not verified | |
| Support extra security schemes for webhooks | Not verified | |
