import { Module } from '@nestjs/common';
import { CompanyInvoiceService } from 'src/CompanyInvoice/CompanyInvoice.service';
import { CompanyInvoiceController } from 'src/CompanyInvoice/CompanyInvoice.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { CompanyInvoiceSchemaSchema } from 'src/CompanyInvoice/CompanyInvoice.schema';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { UserModule } from 'src/user/user.module';
import { EmailModule } from 'src/emails/email.module';
import { SchedulerRegistryModule } from 'src/schedulerRegistry/schedulerRegistry.module';
import { MailService } from 'src/MailService';
import { CompanyModule } from 'src/company/company.module';
@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    UserModule,
    EmailModule,
    CompanyModule,
    SchedulerRegistryModule,
    MongooseModule.forFeature([
      {
        name: 'CompanyInvoice',
        schema: CompanyInvoiceSchemaSchema,
      },
    ]),
  ],
  providers: [
    CompanyInvoiceService,
    MailService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [CompanyInvoiceController],
  exports: [CompanyInvoiceService],
})
export class CompanyInvoiceModule {}
