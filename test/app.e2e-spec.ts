import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';

describe('Application smoke tests (e2e)', () => {
  let app: INestApplication;

  jest.setTimeout(30000);

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/auth/csrf issues a public CSRF token', () => {
    return request(app.getHttpServer())
      .get('/api/auth/csrf')
      .expect(200)
      .expect(({ body }) => {
        if (typeof body.csrfToken !== 'string' || body.csrfToken.length === 0) {
          throw new Error('CSRF token was not returned');
        }
      });
  });

  it('GET /api/auth/me rejects an unauthenticated request', () => {
    return request(app.getHttpServer())
      .get('/api/auth/me')
      .expect(401);
  });

  it('GET /api/health reports application database status', () => {
    return request(app.getHttpServer())
      .get('/api/health')
      .expect(200)
      .expect(({ body }) => {
        if (body.status !== 'ok' || body.database !== 'connected') {
          throw new Error('Health endpoint did not report a healthy database');
        }
      });
  });
});
