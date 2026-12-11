
import {
  Controller,
  Get,
  ServiceUnavailableException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { CloudinaryService } from './cloudinary.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth-guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '@prisma/client';

@ApiTags('Cloudinary')
@ApiCookieAuth('access-token')
@Controller('cloudinary')
@UseGuards(JwtAuthGuard)
export class CloudinaryController {
  constructor(
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  @Get('ping')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @ApiOperation({
    summary: 'Check Cloudinary connection',
  })
  async ping() {
    try {
      return await this.cloudinaryService.ping();
    } catch {
      throw new ServiceUnavailableException(
        'Cloudinary is currently unavailable',
      );
    }
  }
}
