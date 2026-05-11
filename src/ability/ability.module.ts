import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { abilityController } from './ability.controller';
import { AbilitySchema } from './ability.schema';
import { AbilityService } from './ability.service';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    MongooseModule.forFeature([
      {
        name: 'Ability',
        schema: AbilitySchema,
      },
    ]),
  ],
  providers: [
    AbilityService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [abilityController],
  exports: [AbilityService],
})
export class AbilityModule {}
