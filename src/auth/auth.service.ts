import { Injectable, NotFoundException } from '@nestjs/common';
import { UserService } from '../user/user.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { abilityToString, decryptString, encryptString } from 'src/utils';
import 'dotenv/config';
import { stringify } from 'querystring';
@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
  ) {}

  async validateUser(email: string, password: string): Promise<any> {
    const user = await this.userService.findUser(email);
    const isPasswordMatch = await bcrypt.compare(password, user.password);
    if (user && isPasswordMatch && user.status === 'active') {
      return user;
    }
    return null;
  }

  async login(user: any) {
    const payload = {
      email: user.profileData.userAbout.email,
      sub: user._id,
      role: user.profileData.role,
      instanceId: user?.instanceId,
    };
    const access_token = this.jwtService.sign(payload, {
      secret: process.env.JWT_SECRET,
    });

    const role = encryptString(
      user.profileData.role,
      access_token.slice(0, 16),
    );

    const ability = encryptString(
      abilityToString(user.ability),
      access_token.slice(0, 16),
    );

    const userData = {
      ...user,
      role: role,
      ability: ability,
      landingurl: user.profileData.landingurl,
    };

    return {
      access_token: access_token,
      user_data: {
        ...userData,
        restricted: user.profileData.restricted,
        endOffer: user.profileData.endOffer,
        avatar: user.profileData.header.avatar,
        email: user.profileData.userAbout.email,
        username: user.profileData.header.username,
        landingurl: user.profileData.landingurl,
      },
    };
  }

  async genToken() {
    const payload = {
      email: 'gest@gest.com',
      sub: 'a78ùaa14iotr',
      role: 'member',
    };
    const access_token = this.jwtService.sign(payload, {
      secret: process.env.JWT_SECRET,
    });

    return access_token;
  }
}
