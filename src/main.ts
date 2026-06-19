import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { HttpAdapterHost } from '@nestjs/core';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './all-exceptions.filter';
import { CollaborationService } from './collaboration/collaboration.service';
import { Logger } from 'nestjs-pino';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  app.enableCors();
  app.setGlobalPrefix('api/v1');
  app.enableShutdownHooks();

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const { httpAdapter } = app.get(HttpAdapterHost);
  app.useGlobalFilters(new AllExceptionsFilter(httpAdapter));

  const collaborationService = app.get(CollaborationService);
  await collaborationService.start();

  await app.listen(process.env.PORT ?? 3000);

  console.log(`HTTP server running on port ${process.env.PORT ?? 3000}`);
  console.log(
    `Collaboration server running on port ${process.env.COLLABORATION_PORT ?? 1234}`,
  );
}

void bootstrap();
