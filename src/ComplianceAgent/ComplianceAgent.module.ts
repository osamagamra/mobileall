import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ComplianceAgentController } from './ComplianceAgent.controller';
import { ComplianceAgentService } from './ComplianceAgent.service';
import {
  NoteFrais,
  NoteFraisSchema,
} from '../NoteFrais/NoteFrais.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: NoteFrais.name, schema: NoteFraisSchema },
    ]),
  ],
  controllers: [ComplianceAgentController],
  providers: [ComplianceAgentService],
  exports: [ComplianceAgentService],
})
export class ComplianceAgentModule {}
