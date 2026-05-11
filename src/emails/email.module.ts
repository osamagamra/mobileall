import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigemailSchema } from './Configemail.schema';
import { InterviewController } from './email.controller';
import { EmailSchema } from './email.schema';
import { EmailService } from './email.service';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { GroupemailSchema } from './Groupemail.schema';
import { GlobalVarModule } from 'src/configuration/globalVariableSettings/globalVar.module';
@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    GlobalVarModule,
    MongooseModule.forFeature([{ name: 'Email', schema: EmailSchema }]),
    MongooseModule.forFeature([
      { name: 'Groupemail', schema: GroupemailSchema },
    ]),
    MongooseModule.forFeature([
      { name: 'Configemail', schema: ConfigemailSchema },
    ]),
  ],
  providers: [
    EmailService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [InterviewController],
  exports: [EmailService],
})
export class EmailModule {}
