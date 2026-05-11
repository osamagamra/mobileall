import { forwardRef, Module } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { CooptationSchema } from 'src/cooptation/cooptation.schema';
import { OfferSchema } from 'src/offer/offer.schema';
import { ParRoleModule } from 'src/parRoles/parRoles.module';
import { parRolesService } from 'src/parRoles/parRoles.service';
import { UserController } from './user.controller';
import { UserSchema } from './user.schema';
import { UserService } from './user.service';
import { NavBookService } from 'src/navbookmarks/navbookmarks.service';
import { FavoriteSchema } from 'src/navbookmarks/navbookmarks.schema';
import { NotificationSchema } from '../notification/notification.schema';
import { SocketGateway } from 'src/socketIO/socket.gateway';
import { globalVarSchema } from 'src/configuration/globalVariableSettings/globalVar.schema';
import { NotificationModule } from '../notification/notification.module';
import { GlobalVarService } from '../configuration/globalVariableSettings/globalVar.service';
import { SocketModule } from 'src/socketIO/socket.module';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { BCSchemaSchema } from 'src/configuration/BC/BC.schema';
import { CvtechSchema } from 'src/CvTech/cvtech.schema';
import { CRAConfigModule } from 'src/configuration/CRAconfig/craConfig.module';
import { CompanySchema } from 'src/company/company.Schema';
import { legalDocModule } from 'src/legalDoc/legalDoc.module';
import { legalDocService } from 'src/legalDoc/legalDoc.service';
import { legalDocSchema } from 'src/legalDoc/legalDoc.schema';
import { ParListModule } from 'src/configuration/parListSelect/parList.module';
import { CompteResSchema } from 'src/compteResultat/compte-res.schema';
import { QualificationModule } from 'src/qualification/qualification.module';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),

    SocketModule,
    ParListModule,
    ParRoleModule,
    QualificationModule,
    forwardRef(() => NotificationModule),

    CRAConfigModule,
    MongooseModule.forFeature([{ name: 'User', schema: UserSchema }]),
    MongooseModule.forFeature([{ name: 'Offer', schema: OfferSchema }]),
    MongooseModule.forFeature([{ name: 'CompteRes', schema: CompteResSchema }]),
    MongooseModule.forFeature([{ name: 'BC', schema: BCSchemaSchema }]),
    MongooseModule.forFeature([{ name: 'Company', schema: CompanySchema }]),
    MongooseModule.forFeature([
      {
        name: 'legalDoc',
        schema: legalDocSchema,
      },
    ]),

    MongooseModule.forFeature([
      {
        name: 'cooptation',
        schema: CooptationSchema,
      },
    ]),
    MongooseModule.forFeature([
      {
        name: 'Favorite',
        schema: FavoriteSchema,
      },
    ]),

    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
    MongooseModule.forFeature([{ name: 'Cvtech', schema: CvtechSchema }]),
    MongooseModule.forFeature([
      {
        name: 'GlobalVar',
        schema: globalVarSchema,
      },
    ]),
  ],
  providers: [
    UserService,
    JwtService,
    NavBookService,
    GlobalVarService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [UserController],
  exports: [UserService, JwtService, NavBookService, GlobalVarService],
})
export class UserModule {}
