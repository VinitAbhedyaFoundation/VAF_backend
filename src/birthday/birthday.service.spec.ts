import { BirthdayService } from './birthday.service';

describe('BirthdayService', () => {
  let service: BirthdayService;
  let database: any;
  let mailService: any;
  let originalBirthdayCc: string | undefined;
  let originalAdminCc: string | undefined;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-07-10T05:30:00.000Z'));
    originalBirthdayCc = process.env.BIRTHDAY_ADMIN_CC;
    originalAdminCc = process.env.ADMIN_EMAIL_CC;
    delete process.env.BIRTHDAY_ADMIN_CC;
    delete process.env.ADMIN_EMAIL_CC;

    database = {
      user: {
        findMany: jest.fn(),
      },
      notification: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
    };
    mailService = {
      sendMail: jest.fn(),
    };
    service = new BirthdayService(database, mailService);
  });

  afterEach(() => {
    jest.useRealTimers();
    if (originalBirthdayCc === undefined) {
      delete process.env.BIRTHDAY_ADMIN_CC;
    } else {
      process.env.BIRTHDAY_ADMIN_CC = originalBirthdayCc;
    }
    if (originalAdminCc === undefined) {
      delete process.env.ADMIN_EMAIL_CC;
    } else {
      process.env.ADMIN_EMAIL_CC = originalAdminCc;
    }
  });

  it('sends birthday wishes to configured CC recipients and records deduplication', async () => {
    process.env.BIRTHDAY_ADMIN_CC = 'admin1@example.com, admin2@example.com';
    database.user.findMany
      .mockResolvedValueOnce([
        {
          id: 12,
          name: 'Volunteer',
          email: 'volunteer@example.com',
          birthDate: new Date('2000-07-10T00:00:00.000Z'),
        },
      ])
      .mockResolvedValueOnce([]);
    database.notification.findUnique.mockResolvedValue(null);
    mailService.sendMail.mockResolvedValue(undefined);
    database.notification.create.mockResolvedValue({ id: 1 });

    await service.sendBirthdayWishes();

    expect(mailService.sendMail).toHaveBeenCalledWith(
      'volunteer@example.com',
      expect.any(String),
      expect.stringContaining('Dear Volunteer'),
      ['admin1@example.com', 'admin2@example.com'],
    );
    expect(database.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 12,
        dedupKey: 'birthday:2026-07-10:12',
      }),
    });
  });

  it('skips duplicate birthday notifications on retry', async () => {
    database.user.findMany
      .mockResolvedValueOnce([
        {
          id: 12,
          name: 'Volunteer',
          email: 'volunteer@example.com',
          birthDate: new Date('2000-07-10T00:00:00.000Z'),
        },
      ])
      .mockResolvedValueOnce([]);
    database.notification.findUnique.mockResolvedValue({ id: 99 });

    await service.sendBirthdayWishes();

    expect(mailService.sendMail).not.toHaveBeenCalled();
    expect(database.notification.create).not.toHaveBeenCalled();
  });
});
