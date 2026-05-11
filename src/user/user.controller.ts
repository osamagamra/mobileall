import {
  Controller,
  Request,
  Get,
  Post,
  Body,
  UseGuards,
  Put,
  Param,
  NotFoundException,
  Delete,
  UseInterceptors,
  UploadedFile,
  Patch,
} from '@nestjs/common';
import {
  CreateUserDTO,
  UpdateShowAdvantagesItemDto,
} from './dtos/create-user-dto';
import { UserService } from 'src/user/user.service';
import { Role } from 'src/auth/enums/role.enum';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import * as xlsx from 'xlsx';
import {
  ResetUserAdminPasswordDto,
  ResetUserPasswordDto,
} from './dtos/ResetUserPasswordDto';
import { JwtService } from '@nestjs/jwt';
import 'dotenv/config';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
@Controller('/api/user')
@UseInterceptors(CustomCacheInterceptor)
export class UserController {
  constructor(
    private userService: UserService,
    private jwtService: JwtService,
  ) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get('/Rec/offer/:id')
  async findRecOffer(@Param('id') id: string) {
    const user = await this.userService.findRecOffer(id);
    if (!user) throw new NotFoundException('User does not exist!');
    return user;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get('/member')
  async findUsersMembers() {
    const user = await this.userService.findUsersMembers();
    if (!user) throw new NotFoundException('User does not exist!');
    return user;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Put('/update/TJM/:id/:TJM')
  async updateuserTJM(@Param('id') id: string, @Param('TJM') TJM: string) {
    const user = await this.userService.updateuserTJM(id, TJM);
    if (!user) throw new NotFoundException('User does not exist!');
    return user;
  }

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Get('/leadBord')
  async findUsersLeadBord() {
    const user = await this.userService.findUsersLeadBord(true);
    if (!user) throw new NotFoundException('Users does not exist!');
    return user;
  }

  @Get('/findUsersByType/:type')
  async findUsersByType(@Param('type') type: string) {
    const user = await this.userService.findUsersByType(type);
    if (!user) throw new NotFoundException('Users does not exist!');
    return user;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member)
  @Get('/score/all')
  async allUserScore() {
    const user = await this.userService.findUsersLeadBord(false);
    if (!user) throw new NotFoundException('Users does not exist!');
    return user;
  }

  @Put('/update/firstLogin/:id')
  async UpdateUserRGPD(@Param('id') id: string) {
    const user = await this.userService.UpdateUserRGPD(id);
    if (!user) throw new NotFoundException('User does not exist!');
    return user;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.CompanyMember,
    Role.CompanyCandidat,

    Role.CompanyAdmin,
  )
  @Put('/myprofile/:id')
  async UpdateProfile(@Param('id') id: string, @Body() UserDTO: CreateUserDTO) {
    const user = await this.userService.updateuserprofile(id, UserDTO);
    if (!user) throw new NotFoundException('User does not exist!');
    return user;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.CompanyMember,
    Role.CompanyCandidat,

    Role.CompanyAdmin,
  )
  @Get('/MyScore/:id')
  async calculateScoreCoopt(@Param('id') id: string) {
    const score = await this.userService.calculateScoreCoopt(id);
    return { score: score.score, details: score.details, userId: id };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Put('/updateCooptation/status/:memberId/:cooptationId/:status')
  async updateCooptationstatus(
    @Param('memberId') memberId: string,
    @Param('cooptationId') cooptationId: string,
    @Param('status') status: string,
  ) {
    const cooptation = await this.userService.updateCooptationstatus(
      memberId,
      cooptationId,
      status,
    );
    if (!cooptation) throw new NotFoundException('cooptation does not exist!');
    return cooptation;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Put('/updateCooptation/TrastRate/:cooptationId/:newRate')
  async updateCooptationTrastRate(
    @Param('cooptationId') cooptationId: string,
    @Param('newRate') newRate: string,
  ) {
    const cooptation = await this.userService.updateCooptationtrastRate(
      cooptationId,
      newRate,
    );
    if (!cooptation) throw new NotFoundException('cooptation does not exist!');
    return cooptation;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Put('/AssignQualificator/:id/:qualificatorId')
  async AssignQualificator(
    @Param('id') id: string,
    @Param('qualificatorId') qualificatorId: string,
  ) {
    const cooptation = await this.userService.AssignQualificator(
      id,
      qualificatorId,
    );
    if (!cooptation) throw new NotFoundException('user does not exist!');
    return cooptation;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Put('/viewProfile/:id/:view')
  async viewProfile(@Param('id') id: string, @Param('view') view: string) {
    const cooptation = await this.userService.viewProfile(id, view);
    if (!cooptation) throw new NotFoundException('user does not exist!');
    return cooptation;
  }

  @Post('/email')
  async getuserByEmail(@Body() email: any) {
    const user = await this.userService.findUser(email.email);
    if (!user) throw new NotFoundException('User does not exist!');
    const payload = {
      email: user.profileData.userAbout.email,
      sub: user._id,
      role: user.profileData.role,
    };
    const access_token = this.jwtService.sign(payload, {
      secret: process.env.JWT_SECRET,
    });
    return { user, token: access_token };
  }

  @Post('/ByCriteria')
  async findUserByCriteria(@Body() filter: any) {
    const user = await this.userService.findUserByCriteria(filter);
    if (!user) throw new NotFoundException('User does not exist!');
    return user;
  }

  @Get('/profileData')
  async findUsersProfile() {
    const user = await this.userService.findUsersProfile();
    if (!user) throw new NotFoundException('User does not exist!');
    return user;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/add/users')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file) {
    const workbook = xlsx.read(file.buffer, { type: 'buffer' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = xlsx.utils.sheet_to_json(worksheet, {
      header: ['username', 'email', 'TJM', 'client', 'contact', 'designation'],
    });
    const listUserAdded = await this.userService.addListeUsers(data);
    return listUserAdded;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Post('/add/users-mapped')
  async uploadMappedUsers(@Body() body: { users: any[] }) {
    const listUserAdded = await this.userService.addListeUsers(body.users);
    return listUserAdded;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Put('/update/:id')
  async updateuser(@Param('id') id: string, @Body() UserDTO: CreateUserDTO) {
    const user = await this.userService.updateuser(id, UserDTO);
    if (!user) throw new NotFoundException('User does not exist!');
    return user;
  }

  @UseGuards(JwtAuthGuard)
  // @Roles(Role.Admin, Role.SuperAdmin,Role.Member,Role.CompanyPartner,     Role.CompanyMember,    Role.CompanyCandidat,

  //Role.CompanyAdmin,)
  @Put('/update/member/:id/:cooptationId')
  async updateCondidat(
    @Param('id') id: string,
    @Param('cooptationId') cooptationId: string,
  ) {
    const user = await this.userService.updateCondidat(id, cooptationId);
    if (!user) throw new NotFoundException('User does not exist!');
    return user;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Put('/activate/:id')
  async activate(@Param('id') id: string) {
    const user = await this.userService.activate(id);
    if (!user) throw new NotFoundException('User does not exist!');
    return user;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('/request/:id/:type')
  async requestMember(@Param('id') id: string, @Param('type') type: string) {
    const user = await this.userService.requestMember(id, type);
    if (!user) throw new NotFoundException('User does not exist!');
    return user;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Put('/deactivate/:id')
  async deactivate(@Param('id') id: string) {
    const user = await this.userService.deactivate(id);
    if (!user) throw new NotFoundException('User does not exist!');
    return user;
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyMember,
    Role.CompanyCandidat,
  )
  @Put('/endOffer/:userId/:endOffer')
  async updateEndOffer(
    @Param('userId') userId: string,
    @Param('endOffer') endOffer: string,
  ) {
    const user = await this.userService.updateEndOffer(userId, endOffer);
    if (!user) throw new NotFoundException('User does not exist!');
    return user;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.CompanyMember,
    Role.CompanyCandidat,

    Role.CompanyAdmin,
  )
  @Put('/reset/password')
  async ResetUserPassword(@Body() restpassDto: ResetUserPasswordDto) {
    const user = await this.userService.ResetUserPassword(restpassDto);
    if (!user) throw new NotFoundException('User does not exist!');
    return user;
  }

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(
  //   Role.Admin,
  //   Role.SuperAdmin,
  //  Role.Member,Role.Guest,

  //   Role.CompanyPartner,
  //   Role.CandidatAdmin,
  //   Role.CandidatMember,
  //   Role.CompanyMember,
  //   Role.CompanyCandidat,
  //   Role.CompanyAdmin,
  // )
  @Put('/reset/mypassword/:id')
  async ResetMyPassword(@Body() password: any, @Param('id') id: string) {
    const user = await this.userService.ResetMyPassword(id, password);
    if (!user) throw new NotFoundException('User does not exist!');
    return user;
  }

  @Get('/userProfile/information/:id')
  async ProfileProgress(@Param('id') id: string) {
    const user = await this.userService.ProfileProgress(id);
    if (!user) throw new NotFoundException('User does not exist!');
    return user;
  }

  //**************************************** ADMIN  **********************************************/

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Put('/admin/update/password')
  async ResetAdminUserPassword(@Body() restpassDto: ResetUserAdminPasswordDto) {
    const user = await this.userService.ResetAdminUserPassword(restpassDto);
    if (!user) throw new NotFoundException('User does not exist!');
    return user;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Put('/update/skills/:id')
  async UpdateUserSkills(@Param('id') id: string, @Body() skills: string[]) {
    const user = await this.userService.UpdateUserSkills(id, skills);
    if (!user) throw new NotFoundException('User does not exist!');
    return user;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.CompanyAdmin)
  @Delete('/:id')
  async DeleteUser(@Param('id') id: string) {
    const user = await this.userService.deleteuser(id);
    if (!user) throw new NotFoundException('User does not exist!');
    return { message: 'USER DELETED ' };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Get('/role')
  async findUserByRole() {
    const user = await this.userService.findUserByRole();
    if (!user) throw new NotFoundException('User does not exist!');
    return user;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyMember,
    Role.CompanyCandidat,

    Role.CompanyAdmin,
  )
  @Get('/')
  async findUsers() {
    const user = await this.userService.findUsers();
    if (!user) throw new NotFoundException('User does not exist!');
    return user;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyMember,
    Role.CompanyCandidat,

    Role.CompanyAdmin,
  )
  @Patch('/show-advantages')
  async updateShowAdvantagesBulk(
    @Body() updates: UpdateShowAdvantagesItemDto[],
  ) {
    if (!updates || updates.length === 0) {
      throw new NotFoundException('No users provided to update');
    }

    const result = await this.userService.updateShowAdvantagesBulk(updates);

    if (!result) {
      throw new NotFoundException('Users not found or not updated');
    }

    return result;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CompanyMember,
    Role.CompanyCandidat,

    Role.CompanyAdmin,
  )
  @Get('by-permission/:subject')
  async getUsersByPermission(@Param('subject') subject: string) {
    const users = await this.userService.getUsersByPermission(subject);
    if (!users || users.length === 0)
      throw new NotFoundException('No users found for given permission');
    return users;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/byfilters')
  async findUsersByFilters(@Body() filters: any) {
    return await this.userService.findUsersByFilters(filters);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('/recalculate-onboarding')
  async recalculateOnboarding() {
    return await this.userService.recalculateAllOnboarding();
  }

  @Get('/:id')
  async findUsersById(@Param('id') id: string) {
    const user = await this.userService.findUserById(id);
    if (!user) throw new NotFoundException('User does not exist!');
    return user;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.CompanyMember,
    Role.CompanyCandidat,

    Role.CompanyAdmin,
  )
  @Put('/isOnline/:userId/:val')
  async updateIsOnline(
    @Param('userId') userId: string,
    @Param('val') val: boolean,
  ) {
    const user = await this.userService.updateIsOnline(userId, val);
    return user;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    Role.Admin,
    Role.SuperAdmin,
    Role.Member,
    Role.Guest,

    Role.CompanyPartner,
    Role.CandidatAdmin,
    Role.CandidatMember,
    Role.CompanyMember,
    Role.CompanyCandidat,

    Role.CompanyAdmin,
  )
  @Put('/isQualificator/:userId')
  async updateisQualificator(@Param('userId') userId: string) {
    const user = await this.userService.updateisQualificator(userId);
    return user;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Member, Role.CompanyAdmin)
  @Patch('/onboarding/:id/:stepId')
  async updateOnboardingStep(
    @Param('id') id: string,
    @Param('stepId') stepId: string,
  ) {
    return this.userService.updateOnboardingStep(id, stepId);
  }
}
