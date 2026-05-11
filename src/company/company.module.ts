import { Module } from '@nestjs/common';
import { CompanyController } from './company.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { CompanySchema } from './company.Schema';
import { CompanyService } from './company.service';
import { FavoriteSchema } from 'src/navbookmarks/navbookmarks.schema';
import { UserSchema } from 'src/user/user.schema';
import { NavBookService } from 'src/navbookmarks/navbookmarks.service';
import { parRolesService } from 'src/parRoles/parRoles.service';
import { ParRolesSchema } from 'src/parRoles/parRoles.schema';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    MongooseModule.forFeature([{ name: 'Company', schema: CompanySchema }]),
    MongooseModule.forFeature([{ name: 'User', schema: UserSchema }]),
    MongooseModule.forFeature([
      {
        name: 'Favorite',
        schema: FavoriteSchema,
      },
    ]),
    MongooseModule.forFeature([
      {
        name: 'ParRoles',
        schema: ParRolesSchema,
      },
    ]),
  ],
  providers: [
    CompanyService,
    NavBookService,
    parRolesService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [CompanyController],
  exports: [CompanyService, NavBookService, parRolesService],
})
export class CompanyModule {}
