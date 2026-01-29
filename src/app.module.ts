import { Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './modules/common/prisma/prisma.module';
import { HealthModule } from './modules/common/health/health.module';
import { CmsModule } from './modules/cms/cms.module';
import { DiscoveryModule } from './modules/discovery/discovery.module';
import { SyncModule } from './modules/sync/sync.module';

@Module({
  imports: [
    EventEmitterModule.forRoot(),
    PrismaModule,
    HealthModule,
    CmsModule,
    DiscoveryModule,
    SyncModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
