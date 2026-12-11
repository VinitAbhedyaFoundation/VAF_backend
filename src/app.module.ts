
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';

// Feature modules
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { DriveModule } from './drive/drive.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { DatabaseModule } from './database/database.module';
import { AdminModule } from './admin/admin.module';
import { AttendanceModule } from './attendance/attendance.module';
import { MessageModule } from './message/message.module';
import { MailModule } from './mail/mail.module';
import { BirthdayModule } from './birthday/birthday.module';
import { PaymentModule } from './payment/payment.module';
import { CertificateModule } from './certificate/certificate.module';
import { CloudinaryModule } from './cloudinary/cloudinary.module';
import { NewsletterModule } from './newsletter/newsletter.module';
import { CsrfGuard } from './auth/csrf/csrf.guard';
import { HealthController } from './health.controller';

@Module({
  imports: [
    // Global Config
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    // Scheduled tasks
    ScheduleModule.forRoot(),

    // Rate Limiting
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),

    // JWT Config
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_SECRET_KEY');

        if (!secret) {
          throw new Error('JWT_SECRET_KEY is missing');
        }

        return {
          secret,
          signOptions: {
            expiresIn: '1d',
          },
        };
      },
    }),

    // Core modules
    DatabaseModule,

    // Feature modules
    AuthModule,
    UserModule,
    DriveModule,
    DashboardModule,
    AdminModule,
    AttendanceModule,
    MessageModule,
    MailModule,
    BirthdayModule,
    PaymentModule,
    CertificateModule,
    CloudinaryModule,
    NewsletterModule,
  ],

  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: CsrfGuard,
    },
  ],
  controllers: [HealthController],
})
export class AppModule {}
