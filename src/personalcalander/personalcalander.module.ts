import { Module } from '@nestjs/common';
import { PersonalcalanderService } from './personalcalander.service';
import { PersonalcalanderController } from './personalcalander.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { PersonalclanderSchema } from './personalcalander.schema';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),

    MongooseModule.forFeature([
      {
        name: 'Personalcalander',
        schema: PersonalclanderSchema,
      },
    ]),
  ],
  providers: [
    PersonalcalanderService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [PersonalcalanderController],
  exports: [PersonalcalanderService],
})
export class PersonalcalanderModule {}
