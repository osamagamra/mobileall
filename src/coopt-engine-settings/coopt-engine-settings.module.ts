import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CooptEngineSettingsController } from './coopt-engine-settings.controller';
import { CooptEngineSettingsSchema } from './coopt-engine-settings.schema';
import { CooptEngineSettingsService } from './coopt-engine-settings.service';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    MongooseModule.forFeature([
      { name: 'CooptEngineSettings', schema: CooptEngineSettingsSchema },
    ]),
  ],
  providers: [
    CooptEngineSettingsService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [CooptEngineSettingsController],
  exports: [CooptEngineSettingsService],
})
export class CooptEngineSettingsModule {}
