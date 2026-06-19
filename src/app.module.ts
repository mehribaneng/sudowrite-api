import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AiModule } from './ai/ai.module';
import { CollaborationModule } from './collaboration/collaboration.module';
import { DocumentsModule } from './documents/documents.module';
import { HealthController } from './health/health.controller';
import { LoggerModule } from 'nestjs-pino';

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.NODE_ENV !== 'production' ? 'debug' : 'info',
        transport:
          process.env.NODE_ENV !== 'production'
            ? { target: 'pino-pretty' }
            : undefined,
      },
    }),
    ConfigModule.forRoot({ isGlobal: true }),
    CollaborationModule,
    AiModule,
    DocumentsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
