# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.10.0] - 2026-11-28

### Added

- `cacheControl` option of `getApplication`: the value of the `Cache-Control` header on every response of the application, set before any route runs (the OpenAPI validator and the Problem Details responses included). A route that sets its own `Cache-Control` replaces it. Without the option the application sends no `Cache-Control`, as before.

## [0.9.0] - 2026-11-02

### Added

- `getETagFromIfNoneMatch` and `HeaderNames.IF_NONE_MATCH`: read the standard `If-None-Match` header. The old `if-not-match` header is still accepted as a fallback.
- The default error mapping reads `statusCode` as well as `status` and `errorCode`.
- An `ExpectedVersionConflictError` from the event store answers Problem Details with status 412, `code` `VERSION_CONFLICT` and a detail that does not name the stream or its versions. Other errors are unchanged.
- `lazyApplication(building)`: wraps an application that is built asynchronously (such as the result of `getApplication`) into a request handler that supertest accepts, so it can be used with the synchronous test helpers of `@event-driven-io/emmett-expressjs`. A build failure goes to the request through `next`, or answers 500 when there is no `next`.

### Changed

- `getETagFromIfNotMatch` is deprecated in favor of `getETagFromIfNoneMatch`, and throws `MISSING_IF_NOT_MATCH_HEADER` when the header is missing, instead of `MISSING_IF_MATCH_HEADER`.
- `supertest` is no longer a dependency of this package, so it does not go to production.

### Removed

- **Breaking:** the test helpers `ApiSpecification`, `ApiE2ESpecification`, `existingStream`, `expect`, `expectNewEvents`, `expectResponse`, `expectError` and the types `TestRequest`, `ResponseAssert`, `ApiSpecificationAssert`, `E2EResponseAssert` and `ApiE2ESpecificationAssert` are no longer exported. Import them from `@event-driven-io/emmett-expressjs` (same version as `@event-driven-io/emmett`), installed in `devDependencies`, and wrap the application with `lazyApplication` (see Added).

## [0.8.0] - 2026-01-15

### Added

- Environment variable support for Pino HTTP logging:
  - `LOG_HTTP_ENABLED`: Set to `'true'` to enable HTTP logging via environment (default: undefined)
  - `PINO_HTTP_AUTO_LOGGING`: Set to `'false'` to disable automatic request/response logging (default: `'true'`)
- Enhanced `buildPinoHttpOptionsFromEnv()` helper function to construct pino-http options from environment variables
- Integration tests for HTTP logging environment variable configuration

### Changed

- `pinoHttp` option now supports configuration via environment variables when not explicitly provided in code
- Code-provided options take precedence over environment variables (explicit configuration > env vars)
- Updated README documentation with examples of enabling HTTP logging via `LOG_HTTP_ENABLED`

## [0.7.0] - 2026-01-04

### Fixed

- `safeLog.warn` now wraps `Error` instances in `{ err: error }` instead of spreading error properties directly into the log context
- This prevents error properties like `name` from overwriting the logger name (e.g., pino-pretty showing `(Unauthorized)` instead of the actual logger name)

### Added

- New `normalizeWarnContext` function for proper error handling in warn logs
- Unit test for `safeLog.warn` with `Error` instances

## [0.6.0] - 2026-01-03

### Changed

- HTTP 4xx errors now log at `warn` level instead of `error` level
- `supertest` moved from `peerDependencies` to `dependencies` (bundled with package)
- Shopping cart example build now uses a local `tsup.config.ts` with explicit entry points for the app and handlers
- Shopping cart example build no longer uses a post-build patch script or a separate `tsconfig.build.json`
- Shopping cart example adds `tsup` as a dev dependency and simplifies the build script

### Fixed

- Removed `@types/express` and `@types/supertest` from `peerDependencies` (type packages should only be devDependencies)
- Removed `supertest` from `peerDependencies` (now bundled as a direct dependency)
- ESM handler auto-import now resolves on-disk module extensions and caches both resolved and extensionless paths to avoid file URL import failures

## [0.5.0] - 2025-12-31

### Changed

- `Logger` interface now uses canonical `(context, message?)` signature
- `safeLog` translates internal `(msg, data)` calls to `(context, message)` format
- Logger methods are now required (not optional)
- `context` parameter typed as `Record<string, unknown>` for structured logging
- Error logging uses `err` key for Pino compatibility

### Added

- `normalizeContext` and `normalizeErrorContext` internal helpers
- Contract compliance tests for Logger interface
- Shallow copy in normalization to prevent accidental mutation

### Documentation

- Added Logger Contract section to README
- Documented semantic rules for `(context, message)` signature

## [0.4.0] - 2025-12-31

### Added

- Optional observability support with logging and tracing
- `Logger` interface compatible with Pino, Winston, and similar loggers
- `observability: { logger }` option in `ApplicationOptions` for injecting a logger
- `logger` option in `StartApiOptions` for lifecycle event logging
- `tracedOn()` handler wrapper for OpenTelemetry tracing
- `safeLog` utilities for safe optional logging
- Tracing spans: `emmett.http.handle_request`, `emmett.openapi.parse_spec`, `emmett.http.import_handlers`
- `@opentelemetry/api` as a dependency for passive tracing

### Changed

- Replaced all `console.*` calls with optional logger calls (silent by default)
- Internal modules now accept optional logger for debug output

### Documentation

- Added Observability section to README documenting logging and tracing

## [0.3.0] - 2025-12-29

### Added

- Optional Pino HTTP logging via the `pinoHttp` application option
- Optional `pino-http` peer dependency

### Documentation

- Documented optional Pino HTTP usage in the README

## [0.2.0] - 2025-12-26

### Added

- Optional Firebase Auth security handlers (`createFirebaseAuthSecurityHandlers`)
- Firebase Auth example and docs updates
- Unit, integration, and e2e tests for Firebase Auth
- Optional `@my-f-startup/firebase-auth-express` peer dependency

### Changed

- OpenAPI document type updated for broader compatibility

## [0.1.0] - 2025-12-12

### Added

- Initial release of emmett-expressjs-with-openapi as standalone package
- Express.js utilities for Emmett applications with OpenAPI 3.x validation
- Integration with express-openapi-validator library
- Operation handlers with automatic route discovery via operationId
- ESM resolver for TypeScript runtime compatibility
- Handler importer for dynamic module loading
- OpenAPI parser for extracting handler information from specs
- Problem details error handling middleware (RFC 7807)
- ETag-based optimistic concurrency control
- HTTP response helpers (send, sendCreated, sendAccepted, sendProblem)
- Testing utilities: ApiSpecification for integration tests
- Testing utilities: ApiE2ESpecification for end-to-end tests
- Comprehensive test coverage:
  - 32 unit tests (etag utils, error mapping)
  - 21 integration tests (routing, validation, handlers, concurrency)
  - 19 e2e tests (complete workflows)
- Examples:
  - `examples/basic` - Manual routes with validation
  - `examples/with-security` - Security handlers showcase
  - `examples/operation-handlers` - Auto-discovered handlers
  - `examples/shopping-cart` - Complete feature example with event sourcing
- Optional WebAPI integration (initializeHandlers option)

### Changed

- Reorganized test structure with flat directory layout
- Moved from nested test folders to descriptive camelCase naming
- Made express-openapi-validator a peer dependency (optional)

### Documentation

- Comprehensive README with quick start guide
- Detailed OpenAPI validation documentation
- Shopping cart example with full documentation
- Test organization and naming conventions

[0.8.0]: https://github.com/emmett-community/emmett-expressjs-with-openapi/releases/tag/0.8.0
[0.7.0]: https://github.com/emmett-community/emmett-expressjs-with-openapi/releases/tag/0.7.0
[0.6.0]: https://github.com/emmett-community/emmett-expressjs-with-openapi/releases/tag/0.6.0
[0.5.0]: https://github.com/emmett-community/emmett-expressjs-with-openapi/releases/tag/0.5.0
[0.4.0]: https://github.com/emmett-community/emmett-expressjs-with-openapi/releases/tag/0.4.0
[0.3.0]: https://github.com/emmett-community/emmett-expressjs-with-openapi/releases/tag/0.3.0
[0.2.0]: https://github.com/emmett-community/emmett-expressjs-with-openapi/releases/tag/0.2.0
[0.1.0]: https://github.com/emmett-community/emmett-expressjs-with-openapi/releases/tag/0.1.0
