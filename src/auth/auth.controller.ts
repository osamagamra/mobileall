import {
  Controller,
  Request,
  Get,
  Post,
  Body,
  UseGuards,
  Param,
  UseInterceptors,
} from '@nestjs/common';
import { CreateUserDTO } from '../user/dtos/create-user-dto';
import { UserService } from 'src/user/user.service';
import { AuthService } from './auth.service';
import { LocalAuthGuard } from './guards/local.guard';
import { JwtAuthGuard } from './guards/jwt.guard';
import { Roles } from './decorators/roles.decorator';
import { Role } from './enums/role.enum';
import { RolesGuard } from './guards/roles.guard';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';

@Controller('api/auth')
@UseInterceptors(CustomCacheInterceptor)
export class AuthController {
  constructor(
    private authService: AuthService,
    private userService: UserService,
  ) {}

  @Post('/register')
  async register(@Body() createUserDTO: CreateUserDTO) {
    const user = await this.userService.addUser(createUserDTO);
    return user;
  }
  @Post('/genToken')
  async genToken() {
    const token = await this.authService.genToken();
    return { token };
  }
  @Post(
    '/register/candidat/:cooptationId/:id/:trustrate/:offerid/:primeProfile',
  )
  async registerCandidat(
    @Body() createUserDTO: CreateUserDTO,
    @Param('id') id: string,
    @Param('offerid') offerid: string,
    @Param('trustrate') trustrate: string,
    @Param('cooptationId') cooptationId: string,
    @Param('primeProfile') primeProfile: string,
  ) {
    const user = await this.userService.addUserCandidat(
      createUserDTO,
      id,
      offerid,
      trustrate,
      cooptationId,
      primeProfile,
    );
    return user;
  }

  @UseGuards(LocalAuthGuard)
  @Post('/login')
  async login(@Request() req) {
    return this.authService.login(req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CandidatAdmin, Role.CandidatMember)
  @Get('/candidat')
  getCandidat(@Request() req) {
    return req.user;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SuperAdmin)
  @Post('/loginAsUser')
  async loginAsUser(@Body() body) {
    return this.userService.loginAsUser(body);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Member)
  @Get('/member')
  getProfile(@Request() req) {
    return req.user;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin)
  @Get('/admin')
  getDashboard(@Request() req) {
    return req.user;
  }
}
