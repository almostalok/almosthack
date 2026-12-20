import {EventOperationsController} from './event-operations.controller'
import {AnalyticsController} from './analytics.controller'
import { CredentialsController } from './credentials.controller';
import { Module } from '@nestjs/common';
import { ResultsController } from './results.controller';
import { ResultsService } from './results.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [EventOperationsController, ResultsController, CredentialsController,AnalyticsController],
  providers: [ResultsService],
  exports: [ResultsService],
})
export class ResultsModule {}
