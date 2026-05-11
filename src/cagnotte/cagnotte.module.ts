import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CooptEngineModule } from 'src/coopt-engine/coopt-engine.module';
import { CRAModule } from 'src/CRA/cra.module';
import { CagnotteController } from './cagnotte.controller';
import { CagnotteSchema } from './cagnotte.schema';
import { CagnotteService } from './cagnotte.service';
import { CooptEngineSchema } from './../coopt-engine/coopt-engine.schema';
import { SocketModule } from 'src/socketIO/socket.module';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { UserSchema } from 'src/user/user.schema';
@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    SocketModule,
    forwardRef(() => CooptEngineModule),
    CRAModule,
    MongooseModule.forFeature([{ name: 'User', schema: UserSchema }]),
    MongooseModule.forFeature([
      {
        name: 'Cagnotte',
        schema: CagnotteSchema,
      },
    ]),
  ],
  providers: [
    CagnotteService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  exports: [CagnotteService],
  controllers: [CagnotteController],
})
export class CagnotteModule {}
