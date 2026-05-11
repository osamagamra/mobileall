import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { searchbarController } from './searchbar.controller';
import { SearchNavBarSchema } from './searchbar.schema';
import { SearchNavBarService } from './searchbar.service';
import { NavBookMarksModule } from 'src/navbookmarks/navbookmarks.module';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),

    NavBookMarksModule,
    MongooseModule.forFeature([
      { name: 'SearchNavBar', schema: SearchNavBarSchema },
    ]),
  ],
  providers: [
    SearchNavBarService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [searchbarController],
  exports: [SearchNavBarService],
})
export class SearchNavBarModule {}
