# @emmett-community/emmett-expressjs-with-openapi

Express.js utilities for Emmett applications that want OpenAPI 3.x validation without pulling the whole Emmett core. This package wires [`express-openapi-validator`](https://github.com/cdimascio/express-openapi-validator) into the Emmett application builder so you can validate requests, responses, security handlers, file uploads, and formats from a single OpenAPI document.

[![npm version](https://img.shields.io/npm/v/@emmett-community/emmett-expressjs-with-openapi.svg)](https://www.npmjs.com/package/@emmett-community/emmett-expressjs-with-openapi) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT) [![Build and test](https://github.com/emmett-community/emmett-expressjs-with-openapi/actions/workflows/build_and_test.yml/badge.svg)](https://github.com/emmett-community/emmett-expressjs-with-openapi/actions/workflows/build_and_test.yml)

## Features

- ✅ **OpenAPI 3.x validation** - Validate requests, responses, security, and file uploads.
- ✅ **Operation handlers** - Auto-wire handlers from `operationId` or `x-eov-operation-handler`.
- ✅ **Problem Details middleware** - RFC 7807 error responses out of the box.
- ✅ **ETag helpers** - Built-in optimistic concurrency utilities.
- ✅ **Optional add-ons** - Firebase Auth security handlers and Pino HTTP logging.

## Why this package?

- Built as a standalone module extracted from the original `@event-driven-io/emmett` repo so it can evolve independently.
- Keeps the OpenAPI document as the single source of truth across manual routers, validation, and `operationHandlers`.
- Ships with batteries included: problem-details error handling and examples for real-world setups. The test helpers (`ApiSpecification`, `ApiE2ESpecification`) come from `@event-driven-io/emmett-expressjs`, installed in `devDependencies`, so test tooling stays out of the runtime.

## Installation

```bash
npm install @emmett-community/emmett-expressjs-with-openapi
npm install express-openapi-validator            # optional: OpenAPI validation
npm install pino-http                            # optional: HTTP logging
npm install @my-f-startup/firebase-auth-express  # optional: Firebase Auth handlers
npm install -D @event-driven-io/emmett-expressjs  # optional: Emmett test helpers (development only)
```

### Peer Dependencies

Required:

- `@event-driven-io/emmett` ^0.39.1
- `express` ^4.19.2
- `express-async-errors` ^3.1.1
- `http-problem-details` ^0.1.5

TypeScript types:

- `@types/express` ^4.17.21

Optional (feature-gated):

- `express-openapi-validator` ^5.3.7 (OpenAPI validation)
- `pino-http` ^9.0.0 (HTTP logging)
- `@my-f-startup/firebase-auth-express` 0.1.0 (Firebase Auth handlers)

Versions follow what is listed in `package.json`.

## Quick start

```typescript
import {
  getApplication,
  createOpenApiValidatorOptions,
  startAPI,
} from '@emmett-community/emmett-expressjs-with-openapi';

const app = await getApplication({
  apis: [myApi],
  openApiValidator: createOpenApiValidatorOptions('./openapi.yaml', {
    validateRequests: true,
    validateResponses: process.env.NODE_ENV === 'development',
  }),
});

startAPI(app, { port: 3000 });
```

## Configuration

### OpenAPI validation

```typescript
const app = await getApplication({
  apis: [myApi],
  openApiValidator: createOpenApiValidatorOptions('./openapi.yaml', {
    validateRequests: true,
    validateResponses: true,
    operationHandlers: './handlers',
  }),
});
```

Prefer to parse the spec once and share it? Load the `.yml` document manually and reuse it for routing, validation, and automatic `operationHandlers`.

```typescript
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

const spec = parse(
  readFileSync(new URL('./openapi.yml', import.meta.url), 'utf-8'),
);

const app = await getApplication({
  apis: [usersApi],
  openApiValidator: createOpenApiValidatorOptions(spec, {
    operationHandlers: path.join(path.dirname(import.meta.url), './handlers'),
  }),
});
```

Highlights:

- Enable/disable request or response validation, including per-field tweaks (coercion, unknown query params, removing additional fields, etc.).
- Register custom security handlers with `validateSecurity.handlers`.
- Serve the parsed spec via `serveSpec`, configure file upload limits, ignore health-check routes, or validate the spec itself.
- Reuse `$ref` parsing, custom formats, and file upload middleware exactly as in the upstream validator.

### Cache-Control

A gateway or a CDN in front of the application decides what to cache from the `Cache-Control` header of the response. The `cacheControl` option sets one value on every response of the application: the routes of `apis`, the routes wired by the OpenAPI validator, the errors the validator answers and the Problem Details responses. The header is set before any route runs, so a route that sets its own `Cache-Control` replaces it. Without the option the application sends no `Cache-Control`.

```typescript
const app = await getApplication({
  apis: [myApi],
  cacheControl: 'private, no-store',
});
```

### Logging (optional)

Install the optional peer to enable HTTP request/response logging:

```bash
npm install pino-http
```

#### Via Code

```typescript
const app = await getApplication({
  pinoHttp: true, // defaults
  // or:
  pinoHttp: { autoLogging: false },
});
```

#### Via Environment Variables

Set `LOG_HTTP_ENABLED` environment variable to enable HTTP logging:

```bash
export LOG_HTTP_ENABLED=true
```

Optional environment variables:
- `PINO_HTTP_AUTO_LOGGING`: Set to `false` to disable automatic request/response logging (default: `true`)

```bash
export LOG_HTTP_ENABLED=true
export PINO_HTTP_AUTO_LOGGING=false
```

Then in your code:

```typescript
const app = await getApplication({});
```

**Note:** Options passed via code take precedence over environment variables.

See the full options in the [`pino-http` docs](https://github.com/pinojs/pino-http).

### Firebase Auth (optional)

If you use Firebase Authentication, install the optional peer and plug it into OpenAPI security handlers:

```bash
npm install @my-f-startup/firebase-auth-express
```

```typescript
import admin from 'firebase-admin';
import {
  createFirebaseAuthSecurityHandlers,
  createOpenApiValidatorOptions,
  getApplication,
} from '@emmett-community/emmett-expressjs-with-openapi';

admin.initializeApp();

const app = await getApplication({
  apis: [myApi],
  openApiValidator: createOpenApiValidatorOptions('./openapi.yaml', {
    validateSecurity: {
      handlers: createFirebaseAuthSecurityHandlers(),
    },
  }),
});
```

`@my-f-startup/firebase-auth-express` relies on `firebase-admin`. Make sure the Admin SDK is installed, initialized, and configured for your environment (credentials or emulator).

## Error responses

Errors are answered as Problem Details (`application/problem+json`). The default mapping takes the HTTP status from `status`, `statusCode` or `errorCode` of the error (100 to 599, otherwise 500) and the `detail` from its message. Pass `mapError` to customize it.

An `ExpectedVersionConflictError` from the event store is answered with status 412, `code` `VERSION_CONFLICT` and a generic detail, so the stream name and versions are not exposed:

```json
{
  "status": 412,
  "detail": "The resource was changed by another request. Reload it and try again.",
  "code": "VERSION_CONFLICT"
}
```

## Observability

This package supports optional logging and tracing.

### Logging

Inject a Pino-compatible logger:

```typescript
import pino from 'pino';

const logger = pino();

const app = await getApplication({
  observability: { logger },
});

startAPI(app, { port: 3000, logger });
```

No logs are emitted when logger is not provided.

#### Logger Contract

This package defines the canonical Logger interface for the Emmett ecosystem. Implementations (Pino, Winston, etc.) MUST adapt to this contract.

```typescript
interface Logger {
  debug(context: Record<string, unknown>, message?: string): void;
  info(context: Record<string, unknown>, message?: string): void;
  warn(context: Record<string, unknown>, message?: string): void;
  error(context: Record<string, unknown>, message?: string): void;
}
```

**Semantic Rules:**

- `context` (first parameter): Structured data for the log entry
- `message` (second parameter): Human-readable message
- The order is never inverted

Pino implements this contract natively. For other loggers like Winston, you need to create an adapter.

> **Note**: The adapter example below is for demonstration purposes only. It is NOT part of the public API and NOT an official recommendation. Users must implement their own adapters for non-Pino loggers.

```typescript
import winston from 'winston';
import type { Logger } from '@emmett-community/emmett-expressjs-with-openapi';

const winstonLogger = winston.createLogger({ /* config */ });

const logger: Logger = {
  debug(context, message) {
    winstonLogger.debug(message ?? '', context);
  },
  info(context, message) {
    winstonLogger.info(message ?? '', context);
  },
  warn(context, message) {
    winstonLogger.warn(message ?? '', context);
  },
  error(context, message) {
    winstonLogger.error(message ?? '', context);
  },
};
```

### Tracing

If your application initializes OpenTelemetry, this package will emit spans automatically. Tracing is passive - spans are no-ops when OpenTelemetry is not configured.

```typescript
import { tracedOn, OK } from '@emmett-community/emmett-expressjs-with-openapi';

router.post('/carts', tracedOn(async (req) => {
  // Your handler logic
  return OK({ body: { success: true } });
}));
```

This package never initializes OpenTelemetry - configure your tracer provider in your application.

## API Reference

### Application

- `getApplication(options)` - Creates and configures the Express app.
- `startAPI(app, options)` - Starts the HTTP server.

### OpenAPI

- `createOpenApiValidatorOptions(apiSpec, options)` - Helper to assemble OpenAPI validator config.
- `isOpenApiValidatorAvailable()` - Type guard for optional validator dependency.
- `createFirebaseAuthSecurityHandlers(options)` - Firebase Auth security handlers.
- `registerHandlerModule(handlersPath, module)` - Manual registration for operation handlers.

### HTTP helpers

- `send`, `sendCreated`, `sendAccepted`, `sendProblem` - Standard HTTP responses.

### ETag helpers

- `toWeakETag`, `getETagFromIfMatch`, `getETagFromIfNoneMatch`, `getETagValueFromIfMatch`, `setETag`.
- `getETagFromIfNotMatch` is deprecated, use `getETagFromIfNoneMatch`.

### Testing helpers

`ApiSpecification`, `ApiE2ESpecification`, `existingStream`, `expectNewEvents`, `expectResponse` and `expectError` come from `@event-driven-io/emmett-expressjs` (install it in `devDependencies`, with the same version as `@event-driven-io/emmett`). This package exported its own copy until 0.8.0.

`getApplication` is asynchronous, and the Emmett helpers expect the application right away. Wrap it with `lazyApplication`:

```typescript
import { ApiSpecification, expectResponse } from '@event-driven-io/emmett-expressjs';
import { getApplication, lazyApplication } from '@emmett-community/emmett-expressjs-with-openapi';

const given = ApiSpecification.for(
  () => getInMemoryEventStore(),
  (eventStore) => lazyApplication(getApplication({ apis: [shoppingCartApi(eventStore)] })),
);
```

See [`docs/openapi-validation.md`](docs/openapi-validation.md) for the full matrix of options and extended examples.

## Testing

The package includes comprehensive test coverage:

- **Unit tests** (`test/unit/`) - Utilities for ETag handling, error mapping
- **Integration tests** (`test/integration/`) - Basic routing, OpenAPI validation, operation handlers, optimistic concurrency
- **E2E tests** (`test/e2e/`) - End-to-end workflows for all features

### Running tests

```bash
# Unit tests
npm run test:unit

# Integration tests
npm run test:int

# E2E tests
npm run test:e2e

# All tests
npm test
```

## Examples

Working examples live under `examples/`:

- `examples/shopping-cart` – feature-complete Emmett sample (business logic, memory store/publisher, security handlers, OpenAPI file, unit/int/e2e tests, `.http` scripts).
- Legacy quick starts:
  - `examples/basic` – manual routes + validation (minimal scaffolding).
  - `examples/with-security` – standalone security handler demo.
  - `examples/operation-handlers` – barebones `operationHandlers` showcase.
  - `examples/firebase-auth` – Firebase Auth security handlers with operation handlers.

## Documentation

- **Guide:** [`docs/openapi-validation.md`](docs/openapi-validation.md) – authoritative reference for configuration, advanced usage, and troubleshooting.
- **Emmett docs:** <https://event-driven-io.github.io/emmett/>

## Compatibility

- **Node.js**: tested in CI with 24.x
- **Emmett**: ^0.39.1
- **Express**: ^4.19.2

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Add tests for new functionality
4. Ensure all tests pass
5. Submit a pull request

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Type-check
npm run build:ts

# Run tests
npm test

# Run unit tests only
npm run test:unit

# Run integration tests
npm run test:int

# Run E2E tests
npm run test:e2e
```

## License

MIT

## Related Packages

- [@event-driven-io/emmett](https://github.com/event-driven-io/emmett) - Core Emmett framework
- [@emmett-community/emmett-google-firestore](https://github.com/emmett-community/emmett-google-firestore) - Firestore event store
- [@emmett-community/emmett-google-realtime-db](https://github.com/emmett-community/emmett-google-realtime-db) - Realtime Database inline projections
- [@emmett-community/emmett-google-pubsub](https://github.com/emmett-community/emmett-google-pubsub) - Pub/Sub message bus
- [@event-driven-io/emmett-mongodb](https://github.com/event-driven-io/emmett/tree/main/src/packages/emmett-mongodb) - MongoDB event store

## Support

- [GitHub Issues](https://github.com/emmett-community/emmett-expressjs-with-openapi/issues)
- [Emmett Documentation](https://event-driven-io.github.io/emmett/)

---

Made with ❤️ by the Emmett Community
