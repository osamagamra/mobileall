import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { abilityController } from '../ability/ability.controller';
import { AbilitySchema } from '../ability/ability.schema';
import { parRolesController } from './parRoles.controller';
import { ParRolesSchema } from './parRoles.schema';
import { parRolesService } from './parRoles.service';
import { UserSchema } from 'src/user/user.schema';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),

    MongooseModule.forFeature([
      {
        name: 'ParRoles',
        schema: ParRolesSchema,
      },
    ]),
    MongooseModule.forFeature([{ name: 'User', schema: UserSchema }]),
  ],
  providers: [
    parRolesService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [parRolesController],
  exports: [parRolesService],
})
export class ParRoleModule {}
