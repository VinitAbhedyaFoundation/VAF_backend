
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Role } from '@prisma/client';

import { JwtAuthGuard } from '../auth/guards/jwt-auth-guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';

import { DriveService } from './drive.service';
import { CreateDriveDto } from './dto/create-drive.dto';
import { CreateDriveLocationDto } from './dto/drive-location.dto';
import { UpdateDriveDto } from './dto/update-drive.dto';
import { CompleteDriveDto } from './dto/complete-drive.dto';
import { CreateGuestVolunteerDto } from './dto/create-guest-volunteer.dto';
import { UpdateGuestVolunteerDto } from './dto/update-guest-volunteer.dto';
import { Throttle } from '@nestjs/throttler';

@ApiTags('Drive')
@Controller('drive')
export class DriveController {
  constructor(
    private readonly driveService: DriveService,
  ) { }

  // ================= ADMIN ROUTES =================

  @ApiCookieAuth('access-token')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('newdrive')
  @ApiOperation({
    summary: 'Create a new drive',
    description: 'Admin only',
  })
  async createDrive(@Body() createDriveDto: CreateDriveDto) {
    return this.driveService.createDrive(createDriveDto);
  }

  @ApiCookieAuth('access-token')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('newlocation')
  @ApiOperation({
    summary: 'Create a new drive location',
    description: 'Admin only',
  })
  async createDriveLocation(@Body() dto: CreateDriveLocationDto) {
    return this.driveService.createDriveLocation(dto);
  }

  @ApiCookieAuth('access-token')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Patch(':id')
  @ApiOperation({
    summary: 'Update drive',
    description: 'Admin only',
  })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDriveDto,
  ) {
    return this.driveService.update(id, dto);
  }

  // ================= PUBLIC DRIVE ROUTES =================

  @Get('alldrives')
  @ApiOperation({
    summary: 'Get all drives',
    description: 'Returns paginated drives',
  })
  async getAllDrives(
    @Query('page') page = '1',
    @Query('limit') limit = '10',
  ) {
    return this.driveService.findAllDrives(
      Number(page),
      Number(limit),
    );
  }

  @Get('alllocations')
  @ApiOperation({
    summary: 'Get all locations',
    description: 'Returns paginated locations',
  })
  async getAllLocations(
    @Query('page') page = '1',
    @Query('limit') limit = '10',
  ) {
    return this.driveService.findAllLocations(
      Number(page),
      Number(limit),
    );
  }

  @Get('upcoming')
  @ApiOperation({
    summary: 'Get upcoming drives',
  })
  async getUpcomingDrives() {
    return this.driveService.getUpcomingDrives();
  }

  @Get('date/:date')
  @ApiOperation({
    summary: 'Get drives by date',
  })
  async findByDate(@Param('date') date: string) {
    return this.driveService.findByDate(date);
  }

  // ================= ADMIN GUEST VOLUNTEER ROUTES =================

  @ApiCookieAuth('access-token')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Get('guest-volunteers/:driveId')
  @ApiOperation({
    summary: 'List guest volunteers for a drive',
    description: 'Admin only',
  })
  async getGuestVolunteers(
    @Param('driveId', ParseIntPipe) driveId: number,
  ) {
    return this.driveService.getGuestVolunteers(driveId);
  }

  @ApiCookieAuth('access-token')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Patch('guest-volunteers/:guestId')
  @ApiOperation({
    summary: 'Update guest volunteer hours or waste',
    description:
      'Admin only. Waste updates are restricted to Sambhajinagar Ploggers drives.',
  })
  async updateGuestVolunteer(
    @Param('guestId', ParseIntPipe) guestId: number,
    @Body() dto: UpdateGuestVolunteerDto,
  ) {
    return this.driveService.updateGuestVolunteer(guestId, dto);
  }

  @ApiCookieAuth('access-token')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Post('guest-volunteers/walk-in')
  @ApiOperation({
    summary: 'Register a walk-in guest volunteer',
    description:
      'Admin only. Registers a guest who arrives at a drive without prior registration. Hours and waste start at zero.',
  })
  async registerWalkInGuestVolunteer(
    @Body() dto: CreateGuestVolunteerDto,
  ) {
    return this.driveService.registerGuestVolunteer(dto);
  }

  // ================= PUBLIC GUEST VOLUNTEER ROUTE =================

  @Post('guest-volunteers')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'Register a guest volunteer for a drive',
    description:
      'Public endpoint. Guest registrations start with zero approved hours and zero recorded waste.',
  })
  async registerGuestVolunteer(
    @Body() dto: CreateGuestVolunteerDto,
  ) {
    return this.driveService.registerGuestVolunteer(dto);
  }

  // ================= GET DRIVE BY ID =================

  @Get(':id')
  @ApiOperation({
    summary: 'Get drive by ID',
  })
  async findOne(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.driveService.findOne(id);
  }

  // ================= COMPLETE DRIVE =================

  @ApiCookieAuth('access-token')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin)
  @Patch(':id/complete')
  @ApiOperation({
    summary: 'Mark drive as completed',
    description: 'Admin only',
  })
  completeDrive(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CompleteDriveDto,
  ) {
    return this.driveService.completeDrive(
      id,
      dto.totalWasteKg,
    );
  }
}
