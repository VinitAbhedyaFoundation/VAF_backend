
import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Role, UserStatus } from '@prisma/client';
import { DatabaseService } from '../database/database.service';
import { MailService } from '../mail/mail.service';

@Injectable()
export class BirthdayService {
    private readonly logger = new Logger(BirthdayService.name);

    constructor(
        private readonly databaseService: DatabaseService,
        private readonly mailService: MailService,
    ) { }

    @Cron('0 7 * * *', {
        timeZone: 'Asia/Kolkata',
    })
    async sendBirthdayWishes(): Promise<void> {
        this.logger.log('Starting daily birthday notification job.');

        try {
            const todayParts = new Intl.DateTimeFormat('en-CA', {
                timeZone: 'Asia/Kolkata',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
            }).formatToParts(new Date());
            const todayYear = Number(
                todayParts.find((part) => part.type === 'year')?.value,
            );
            const todayMonth = Number(
                todayParts.find((part) => part.type === 'month')?.value,
            );
            const todayDay = Number(
                todayParts.find((part) => part.type === 'day')?.value,
            );

            const [volunteers, admins] = await Promise.all([
                this.databaseService.user.findMany({
                    where: {
                        role: Role.User,
                        status: UserStatus.Approved,
                        birthDate: {
                            not: null,
                        },
                    },
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        birthDate: true,
                    },
                }),

                this.databaseService.user.findMany({
                    where: {
                        role: {
                            in: [Role.Admin, Role.SuperAdmin],
                        },
                        status: UserStatus.Approved,
                    },
                    select: {
                        email: true,
                    },
                }),
            ]);

            const configuredAdminEmails =
                process.env.BIRTHDAY_ADMIN_CC ||
                process.env.ADMIN_EMAIL_CC;

            const adminEmails = [
                ...new Set(
                    (configuredAdminEmails
                        ? configuredAdminEmails
                            .split(',')
                            .map((email) => email.trim())
                        : admins.map((admin) => admin.email.trim())
                    ).filter((email) =>
                        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
                    ),
                ),
            ];

            const birthdayVolunteers = volunteers.filter((volunteer) => {
                if (!volunteer.birthDate) {
                    return false;
                }

                return (
                    volunteer.birthDate.getUTCMonth() + 1 === todayMonth &&
                    volunteer.birthDate.getUTCDate() === todayDay
                );
            });

            if (birthdayVolunteers.length === 0) {
                this.logger.log('No volunteer birthdays today.');
                return;
            }

            let sentCount = 0;
            let failedCount = 0;

            for (const volunteer of birthdayVolunteers) {
                const email = volunteer.email.trim();
                const dedupKey =
                    `birthday:${todayYear}-${String(todayMonth).padStart(2, '0')}-${String(todayDay).padStart(2, '0')}:${volunteer.id}`;

                const existingNotification =
                    await this.databaseService.notification.findUnique({
                        where: { dedupKey },
                        select: { id: true },
                    });

                if (existingNotification) {
                    this.logger.log(
                        `Skipping duplicate birthday notification for volunteer ${volunteer.id}.`,
                    );
                    continue;
                }

                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                    this.logger.warn(
                        'Skipping a birthday notification because the volunteer email is invalid.',
                    );
                    failedCount++;
                    continue;
                }

                try {
                    await this.mailService.sendMail(
                        email,
                        'Happy Birthday from Vinit Abhedya Foundation!',
                        `Dear ${volunteer.name},

Wishing you a very Happy Birthday!

May your special day bring you happiness, good health, and success. Thank you for being a valued part of the Vinit Abhedya Foundation family and for contributing to our mission.

Keep making a difference!

Warm regards,
Team Vinit Abhedya Foundation`,
                        adminEmails,
                    );

                    try {
                        await this.databaseService.notification.create({
                            data: {
                                userId: volunteer.id,
                                title: 'Happy Birthday',
                                message: 'Birthday wishes sent.',
                                dedupKey,
                            },
                        });
                    } catch (notificationError) {
                        this.logger.error(
                            'Birthday email sent but delivery record could not be stored.',
                            notificationError instanceof Error
                                ? notificationError.message
                                : String(notificationError),
                        );
                    }

                    sentCount++;
                } catch (error) {
                    failedCount++;

                    this.logger.error(
                        'Failed to send a birthday notification.',
                        error instanceof Error ? error.message : String(error),
                    );
                }
            }

            this.logger.log(
                `Birthday notification job completed. Sent: ${sentCount}, Failed: ${failedCount}.`,
            );
        } catch (error) {
            this.logger.error(
                'Birthday notification job failed.',
                error instanceof Error ? error.stack : String(error),
            );
        }
    }
}
