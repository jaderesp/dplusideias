import { Module } from '@nestjs/common';

import { HealthController } from './infrastructure/controllers/health.controller';
import { IdeiasModule } from './infrastructure/controllers/ideias/ideias.module';
import { PrismaModule } from './infrastructure/database/prisma/prisma.module';
import { ConfigModule } from './shared/config/config.module';
import { LoggerModule } from './shared/logger/logger.module';

@Module({
  imports: [ConfigModule, LoggerModule, PrismaModule, IdeiasModule],
  controllers: [HealthController],
})
export class AppModule {}
