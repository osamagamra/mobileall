import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EndOfOfferProcessController } from 'src/endOfOfferProcess/endOfOfferProcess.controller';
import { EndOfOfferProcessSchema } from 'src/endOfOfferProcess/endOfOfferProcess.schema';
import { EndOfOfferProcessService } from 'src/endOfOfferProcess/endOfOfferProcess.service';
import { UserSchema } from 'src/user/user.schema';
import { CooptEngineModule } from 'src/coopt-engine/coopt-engine.module';
import { UserModule } from 'src/user/user.module';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    forwardRef(() => CooptEngineModule),
    UserModule,
    MongooseModule.forFeature([
      { name: 'endOfOfferProcess', schema: EndOfOfferProcessSchema },
    ]),
  ],
  providers: [
    EndOfOfferProcessService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [EndOfOfferProcessController],
  exports: [EndOfOfferProcessService],
})
export class EndOfOfferProcessModule {}
