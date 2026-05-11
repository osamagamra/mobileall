import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Param,
  NotFoundException,
  Delete,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { EmailConfigDTO } from './dtos/Configemail-dtos';
import { EmailDTO } from './dtos/email-dtos';
import { EmailService } from './email.service';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Role } from 'src/auth/enums/role.enum';
import { FileInterceptor } from '@nestjs/platform-express';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { GroupemailDTO } from './dtos/Groupemail-dtos';

@Controller('api/email')
@UseInterceptors(CustomCacheInterceptor)
export class InterviewController {
  constructor(private EmailService: EmailService) {}

  @Post('/')
  async addEmail(@Body() EmailDTO: EmailDTO) {
    const Email = await this.EmailService.addEmail(EmailDTO);
    return Email;
  }

  @Post('/addreplay/:id')
  async updateEmailAddReplay(
    @Param('id') id: string,
    @Body() EmailDTO: EmailDTO,
  ) {
    const Email = await this.EmailService.updateEmailAddReplay(id, EmailDTO);
    return Email;
  }

  @Get('/')
  async getallEmail() {
    const email = await this.EmailService.getAllEmail();
    if (!email) throw new NotFoundException('No Email Found');
    return email;
  }

  @Get('/:id')
  async getemail(@Param('id') id: string) {
    const Email = await this.EmailService.getEmail(id);
    if (!Email) throw new NotFoundException('Email does not exist!');
    return Email;
  }

  @Get('/sent/:email')
  async getSentEmail(@Param('email') email: string) {
    const Email = await this.EmailService.getSentEmail(email);
    if (!Email) throw new NotFoundException('Email does not exist!');
    return Email;
  }

  @Get('/my/:email')
  async getMyEmail(@Param('email') email: string) {
    const Email = await this.EmailService.getMyEmail(email);
    if (!Email) throw new NotFoundException('Email does not exist!');
    return Email;
  }

  @Put('/:id')
  async updateEmail(@Param('id') id: string, @Body() EmailDTO: EmailDTO) {
    const Email = await this.EmailService.updateEmail(id, EmailDTO);
    if (!Email) throw new NotFoundException('Email does not exist');
    return Email;
  }

  @Put('/label/:id')
  async updateEmailLabel(@Param('id') id: string, @Body() label: string[]) {
    const Email = await this.EmailService.updateEmailLabel(id, label);
    if (!Email) throw new NotFoundException('Email does not exist');
  }

  @Put('/update/email/status')
  async updateEmailsStatus(@Body() ids: any) {
    const Email = await this.EmailService.updateEmailsStatus(ids);
    if (!Email) throw new NotFoundException('Email does not exist');
  }

  @Put('/update/Label/:label')
  async updateEmailsLabel(
    @Body() ids: any,
    @Param('label') labeltoadd: string,
  ) {
    const Email = await this.EmailService.updateEmailsLabel(ids, labeltoadd);
    if (!Email) throw new NotFoundException('Email does not exist');
  }

  @Delete('/delete/all')
  async deleteAllEmail(@Body() ids: any) {
    const Email = await this.EmailService.deleteAllEmail(ids);
    if (!Email) throw new NotFoundException('Email does not exist');
  }

  @Delete('/:id')
  async DeleteEmail(@Param('id') id: string) {
    const Email = await this.EmailService.deleteEmail(id);
    if (!Email) throw new NotFoundException('Email does not exist!');
    return { Email: 'Email DELETED ' };
  }

  //***************** Confg ****************************************/

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/add/config/mail')
  async addconfigEmail(@Body() EmailConfigDTO: EmailConfigDTO) {
    const Email = await this.EmailService.addconfigEmail(EmailConfigDTO);
    if (!Email) throw new NotFoundException('Email does not exist');
    return Email;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Delete('/delete/config/mail/:id')
  async deleteconfigEmail(@Param('id') id: string) {
    const Email = await this.EmailService.deleteconfigEmail(id);
    if (!Email) throw new NotFoundException('Email does not exist');
    return Email;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Put('/update/config/mail/:_id')
  async UpdateconfigEmail(
    @Param('_id') id: string,
    @Body() EmailConfigDTO: EmailConfigDTO,
  ) {
    const Email = await this.EmailService.UpdateconfigEmail(id, EmailConfigDTO);
    if (!Email) throw new NotFoundException('Email does not exist');
    return Email;
  }

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.SuperAdmin,
  //   Role.CandidatAdmin,
  //   Role.CandidatMember,
  //  Role.Member,Role.Guest,

  //   Role.CompanyPartner,
  //   Role.CompanyMember,
  //   Role.CompanyAdmin,
  //   Role.CompanyCandidat,
  // )
  @Get('/get/config/mail/:id')
  async getconfigEmailbyid(@Param('id') id: string) {
    const Email = await this.EmailService.getconfigEmailbyid(id);
    if (!Email) throw new NotFoundException('Email does not exist');
    return Email;
  }
  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.SuperAdmin,
  //   Role.CandidatAdmin,
  //   Role.CandidatMember,
  //  Role.Member,Role.Guest,

  //   Role.CompanyPartner,
  //   Role.CompanyMember,
  //   Role.CompanyAdmin,
  //   Role.CompanyCandidat,
  // )
  @Get('/get/config/mail')
  async getconfigEmail() {
    const Email = await this.EmailService.getconfigEmail();
    if (!Email) throw new NotFoundException('Email does not exist');
    return Email;
  }
  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.SuperAdmin,
  //   Role.CandidatAdmin,
  //   Role.CandidatMember,
  //  Role.Member,Role.Guest,

  //   Role.CompanyPartner,
  //   Role.CompanyMember,
  //   Role.CompanyAdmin,
  //   Role.CompanyCandidat,
  // )
  @Get('/get/config/mail/name/:name')
  async getconfigEmailbyname(@Param('name') name: string) {
    const Email = await this.EmailService.getconfigEmailByname(name);
    if (!Email) throw new NotFoundException('Email does not exist');
    return Email;
  }

  //***************** Group ****************************************/

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('/add/group/mail')
  async addGroupEmail(@Body() GroupemailDTO: GroupemailDTO) {
    const Email = await this.EmailService.addGroupEmail(GroupemailDTO);
    if (!Email) throw new NotFoundException('Email does not exist');
    return Email;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Delete('/delete/group/mail/:id/:name')
  async deleteGroupEmail(@Param('id') id: string, @Param('name') name: string) {
    const Email = await this.EmailService.deleteGroupEmail(id, name);
    if (!Email) throw new NotFoundException('Email does not exist');
    return Email;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Put('/update/group/mail/:_id')
  async UpdateGroupEmail(
    @Param('_id') id: string,
    @Body() GroupemailDTO: GroupemailDTO,
  ) {
    const Email = await this.EmailService.UpdateGroupEmail(id, GroupemailDTO);
    if (!Email) throw new NotFoundException('Email does not exist');
    return Email;
  }

  @Get('/get/group/mail/:id')
  async getGroupEmailbyid(@Param('id') id: string) {
    const Email = await this.EmailService.getGroupEmailbyid(id);
    if (!Email) throw new NotFoundException('Email does not exist');
    return Email;
  }

  @Get('/get/group/mail')
  async getGroupEmail() {
    const Email = await this.EmailService.getGroupEmail();
    if (!Email) throw new NotFoundException('Email does not exist');
    return Email;
  }

  @Get('/get/group/mail/user/:user')
  async getGroupEmailByUserId(@Param('user') user: string) {
    const Email = await this.EmailService.getGroupEmailByUserId(user);
    if (!Email) throw new NotFoundException('Email does not exist');
    return Email;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/backup')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file) {
    const fileBuffer = Buffer.from(file.buffer, 'binary');

    const listUserAdded = await this.EmailService.BackUp(fileBuffer.toString());
    return listUserAdded;
  }
}
