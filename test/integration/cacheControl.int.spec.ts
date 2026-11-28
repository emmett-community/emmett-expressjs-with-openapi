import { getInMemoryEventStore } from '@event-driven-io/emmett';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import {
  createOpenApiValidatorOptions,
  getApplication,
  lazyApplication,
  type WebApiSetup,
} from '../../src';
import { shoppingCartApi } from '../fixtures/shopping-cart/api/routerWithOpenApi';

const openApiSpecPath = fileURLToPath(
  new URL('../fixtures/shopping-cart/api/openapi.yml', import.meta.url),
);

const CACHE_CONTROL = 'private, no-store';

const ownHeaderApi: WebApiSetup = (router) => {
  router.get('/own', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.sendStatus(200);
  });
};

void describe('Cache-Control - Integration Tests', () => {
  void it('is sent on a route of apis', async () => {
    const app = lazyApplication(
      getApplication({
        apis: [shoppingCartApi(getInMemoryEventStore())],
        cacheControl: CACHE_CONTROL,
      }),
    );

    const response = await request(app).post(
      `/clients/${randomUUID()}/shopping-carts`,
    );

    assert.equal(response.status, 201);
    assert.equal(response.headers['cache-control'], CACHE_CONTROL);
  });

  void it('is sent on a response that the OpenAPI validator answers', async () => {
    const clientId = randomUUID();
    const app = lazyApplication(
      getApplication({
        apis: [shoppingCartApi(getInMemoryEventStore())],
        openApiValidator: createOpenApiValidatorOptions(openApiSpecPath, {
          validateRequests: true,
          validateResponses: false,
        }),
        cacheControl: CACHE_CONTROL,
      }),
    );

    // The quantity is missing, so the validator answers 400 before any route runs
    const response = await request(app)
      .post(`/clients/${clientId}/shopping-carts/${clientId}/product-items`)
      .set('If-Match', 'W/"1"')
      .send({ productId: '123' });

    assert.equal(response.status, 400);
    assert.equal(response.headers['cache-control'], CACHE_CONTROL);
  });

  void it('is sent on a route that the OpenAPI validator lets through', async () => {
    const app = lazyApplication(
      getApplication({
        apis: [shoppingCartApi(getInMemoryEventStore())],
        openApiValidator: createOpenApiValidatorOptions(openApiSpecPath, {
          validateRequests: true,
          validateResponses: false,
        }),
        cacheControl: CACHE_CONTROL,
      }),
    );

    const response = await request(app).post(
      `/clients/${randomUUID()}/shopping-carts`,
    );

    assert.equal(response.status, 201);
    assert.equal(response.headers['cache-control'], CACHE_CONTROL);
  });

  void it('is sent on a path that no route answers', async () => {
    const app = lazyApplication(
      getApplication({ apis: [], cacheControl: CACHE_CONTROL }),
    );

    const response = await request(app).get('/nothing-here');

    assert.equal(response.status, 404);
    assert.equal(response.headers['cache-control'], CACHE_CONTROL);
  });

  void it('is replaced by the value that a route sets itself', async () => {
    const app = lazyApplication(
      getApplication({ apis: [ownHeaderApi], cacheControl: CACHE_CONTROL }),
    );

    const response = await request(app).get('/own');

    assert.equal(response.status, 200);
    assert.equal(response.headers['cache-control'], 'public, max-age=60');
  });

  void it('is not sent when the option is not set', async () => {
    const app = lazyApplication(
      getApplication({
        apis: [shoppingCartApi(getInMemoryEventStore())],
      }),
    );

    const response = await request(app).post(
      `/clients/${randomUUID()}/shopping-carts`,
    );

    assert.equal(response.status, 201);
    assert.equal(response.headers['cache-control'], undefined);
  });
});
