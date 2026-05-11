import { Module } from '@nestjs/common';
import { ContractsService } from 'src/configuration/Contracts/Contracts.service';
import { ContractsController } from 'src/configuration/Contracts/Contracts.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { ContractsSchemaSchema } from 'src/configuration/Contracts/Contracts.schema';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    MongooseModule.forFeature([
      {
        name: 'Contracts',
        schema: ContractsSchemaSchema,
      },
    ]),
  ],
  providers: [
    ContractsService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [ContractsController],
  exports: [ContractsService],
})
export class ContractsModule {}
