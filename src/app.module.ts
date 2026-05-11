import { Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { ParRoleModule } from './parRoles/parRoles.module';
import { OfferModule } from './offer/offer.module';
import { InterviewModule } from './interview/interview.module';
import { ActualiteModule } from './actualite/actualite.module';
import { AbilityModule } from './ability/ability.module';
import { EmailModule } from './emails/email.module';
import { SocketModule } from './socketIO/socket.module';
import { CommentModule } from './comments/comments.module';
import { EventModule } from './event/event.module';
import { ParListModule } from './configuration/parListSelect/parList.module';
import { CooptationModule } from './cooptation/cooptation.module';
import { CRAModule } from './CRA/cra.module';
import { CRAConfigModule } from './configuration/CRAconfig/craConfig.module';
import { CompanyModule } from './company/company.module';

import { SearchNavBarModule } from './searchNavBar/searchbar.module';
import { CvtechModule } from './CvTech/cvtech.module';
import { FlowModule } from './flow/flow.module';
import { TodoModule } from './todo/todo.module';
import { UserflowModule } from './userflow/userflow.module';
import { CooptEngineModule } from './coopt-engine/coopt-engine.module';
import { PersonalcalanderModule } from './personalcalander/personalcalander.module';
import { CooptEngineSettingsModule } from './coopt-engine-settings/coopt-engine-settings.module';
import { NavBookMarksModule } from './navbookmarks/navbookmarks.module';
import { CagnotteModule } from './cagnotte/cagnotte.module';
import { PaymentModule } from './payment/payment.module';
import { CooptTreeModule } from './coopt-tree-user/coopt-tree.module';
import { InvoiceModule } from './invoice/Invoice.module';
import { RecSystemModule } from './recSystem/recSystem.module';
import { CompteResModule } from './compteResultat/compte-res.module';
import { KafkaModule } from './kafka/kafka.module';
import { ListenerOnModele } from './modele.listener';
import { NotificationModule } from './notification/notification.module';
import { ChatsModule } from './chats/chats.module';
import { GlobalVarModule } from './configuration/globalVariableSettings/globalVar.module';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { ApplicationModule } from './application/application.module';
import { ApplicationFlowModule } from './applicationFlow/Applicationflow.module';
import { ApplicationUserflowModule } from './applicationUserFlow/Applicationuserflow.module';
import { EndOfOfferProcessModule } from './endOfOfferProcess/endOfOfferProcess.module';
import { VariableDePaieModule } from './variableDePaie/variableDePaie.module';
import { variableDePaieConfigModule } from './variableDePaieConfig/variableDePaieConfig.module';
import { InvoiceSettingsModule } from './configuration/InvoiceSettings/invoiceSettings.module';
import { ExtarctionModule } from './Extraction/extarction.module';
import { notifConfigModule } from './notifConfig/notifConfigmodule';
import { MyCvtechModule } from './MyCvTech/MyCvtech.module';
import { feedBackModule } from './feedBack/feedBack.module';
import { postesModule } from './postes/postes.module';
import { RGPDModule } from './RGPD/RGPD.module';
import 'dotenv/config';
import { BaremeKMModule } from './BaremeKM/BaremeKM.module';
import { NoteFraisModule } from './NoteFrais/NoteFrais.module';
import { IpInfoDataModule } from './IpInfo/IpInfoData.module';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { LoggingInterceptor } from './logging.interceptor';
import { CacheModule } from '@nestjs/cache-manager';
import { BCModule } from './configuration/BC/BC.module';
import { ContractsModule } from './configuration/Contracts/Contracts.module';
import { CompanyInvoiceModule } from './CompanyInvoice/CompanyInvoice.module';
import { SchedulerRegistryModule } from './schedulerRegistry/schedulerRegistry.module';
import { legalDocModule } from './legalDoc/legalDoc.module';
import { DashCompResModule } from './DashCompRes/DashCompRes.module';
import { QualificationModule } from './qualification/qualification.module';
import { InstanceModule } from './Instance/Instance.module';
import { documentsRModule } from './documentsRequested/documentsR.module';
import { KanbanModule } from './kanban/kanban.module';
import { ComplianceAgentModule } from './ComplianceAgent/ComplianceAgent.module';

@Module({
  imports: [
    EventEmitterModule.forRoot({ global: true }),
    CacheModule.register({ ttl: 60000, max: 500 }), // TTL 60s, max 500 entrées
    MongooseModule.forRoot(process.env.DATA_BASE_URL),
    SocketModule,
    documentsRModule,
    InstanceModule,
    UserModule,
    AuthModule,
    ParRoleModule,
    OfferModule,
    ActualiteModule,
    InterviewModule,
    DashCompResModule,
    legalDocModule,
    AbilityModule,
    EmailModule,
    CommentModule,
    EventModule,
    CompanyModule,
    ParListModule,
    CooptationModule,
    CRAModule,
    CRAConfigModule,
    SearchNavBarModule,
    CvtechModule,
    FlowModule,
    UserflowModule,
    CooptEngineModule,
    PersonalcalanderModule,
    CooptEngineSettingsModule,
    CagnotteModule,
    NavBookMarksModule,
    PaymentModule,
    CooptTreeModule,
    InvoiceModule,
    RecSystemModule,
    CompteResModule,
    NotificationModule,
    ChatsModule,
    GlobalVarModule,
    KafkaModule,
    TodoModule,
    ApplicationModule,
    ApplicationFlowModule,
    ApplicationUserflowModule,
    EndOfOfferProcessModule,
    variableDePaieConfigModule,
    VariableDePaieModule,
    InvoiceSettingsModule,
    notifConfigModule,
    ExtarctionModule,
    MyCvtechModule,
    feedBackModule,
    RGPDModule,
    postesModule,
    BaremeKMModule,
    NoteFraisModule,
    IpInfoDataModule,
    BCModule,
    ContractsModule,
    CompanyInvoiceModule,
    SchedulerRegistryModule,
    QualificationModule,
    KanbanModule,
    ComplianceAgentModule,
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '../..', 'Cooptalite-main', 'dist'),
    }),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    ListenerOnModele,
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
  ],
})
export class AppModule {}
