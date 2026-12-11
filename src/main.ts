
import 'tsconfig-paths/register';

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Parse cookies from incoming requests
  app.use(cookieParser());

  // Enable graceful shutdown
  app.enableShutdownHooks();

  // Allowed Frontend Origins
  const defaultAllowedOrigins = [
    'http://localhost:8080',
    'http://localhost:5173',
    'https://vaf-frontend.vercel.app',
    'https://vinitabhedyafoundation.com',
    'https://www.vinitabhedyafoundation.com',
  ];
  const configuredOrigins = (process.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const allowedOrigins = [
    ...new Set([...defaultAllowedOrigins, ...configuredOrigins]),
  ];

  // CORS
  app.enableCors({
    origin: (origin, callback) => {
      // Allow Postman, mobile apps, server-to-server requests
      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(null, false);
    },

    credentials: true,

    methods: [
      'GET',
      'POST',
      'PUT',
      'PATCH',
      'DELETE',
      'OPTIONS',
    ],

    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-CSRF-Token',
    ],
  });

  // Security Headers
  app.use(helmet());

  // Global API Prefix
  app.setGlobalPrefix('api');

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Swagger (Development Only)
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('Attendance API')
      .setDescription('Volunteer Management REST API')
      .setVersion('1.0')
      .addCookieAuth(
        'access_token',
        {
          type: 'apiKey',
          in: 'cookie',
          name: 'access_token',
        },
        'access-token',
      )
      .build();

    const document = SwaggerModule.createDocument(
      app,
      config,
    );

    SwaggerModule.setup(
      'swagger',
      app,
      document,
    );
  }

  // Start Server
  const PORT = process.env.PORT || 3000;

  await app.listen(PORT);

  const logger = new Logger('Bootstrap');

  logger.log(
    `Server running on port ${PORT}`,
  );
}

bootstrap();
