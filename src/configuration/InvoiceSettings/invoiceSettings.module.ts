import { Module } from '@nestjs/common';
import { InvoiceSettingsService } from 'src/configuration/InvoiceSettings/invoiceSettings.service';
import { InvoiceSettingsController } from 'src/configuration/InvoiceSettings/invoiceSettings.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { invoiceSettingsSchemaSchema } from 'src/configuration/InvoiceSettings/invoiceSettings.schema';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    MongooseModule.forFeature([
      {
        name: 'InvoiceSettings',
        schema: invoiceSettingsSchemaSchema,
      },
    ]),
  ],
  providers: [
    InvoiceSettingsService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [InvoiceSettingsController],
  exports: [InvoiceSettingsService],
})
export class InvoiceSettingsModule {}
