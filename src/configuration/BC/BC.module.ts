import { forwardRef, Module } from '@nestjs/common';
import { BCService } from 'src/configuration/BC/BC.service';
import { BCController } from 'src/configuration/BC/BC.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { BCSchemaSchema } from 'src/configuration/BC/BC.schema';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { UserModule } from 'src/user/user.module';
import { SchedulerRegistryModule } from 'src/schedulerRegistry/schedulerRegistry.module';
import { EmailModule } from 'src/emails/email.module';
import { MailService } from 'src/MailService';
import { InvoicesSchema } from 'src/invoice/Invoice.schema';
import { CRAModule } from 'src/CRA/cra.module';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    UserModule,
    EmailModule,
    forwardRef(() => CRAModule),
    SchedulerRegistryModule,
    MongooseModule.forFeature([
      {
        name: 'BC',
        schema: BCSchemaSchema,
      },
    ]),
    MongooseModule.forFeature([
      {
        name: 'Invoice',
        schema: InvoicesSchema,
      },
    ]),
  ],
  providers: [
    BCService,
    MailService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [BCController],
  exports: [BCService],
})
export class BCModule {}
