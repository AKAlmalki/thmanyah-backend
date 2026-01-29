import { Module } from '@nestjs/common';
import { DiscoveryModule } from '../discovery/discovery.module';
import { SyncListener } from './sync.listener';

@Module({
  imports: [DiscoveryModule],
  providers: [SyncListener],
})
export class SyncModule {}

