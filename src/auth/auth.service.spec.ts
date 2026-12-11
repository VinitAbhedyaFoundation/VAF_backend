import {
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';

import { AuthService } from './auth.service';

describe('AuthService.changePassword', () => {
  let service: AuthService;
  let database: any;

  beforeEach(() => {
    database = {
      user: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };

    service = new AuthService(
      database,
      {
        get: jest.fn((key: string) =>
          key === 'JWT_SECRET_KEY'
            ? 'unit-test-secret-key-that-is-at-least-32-characters'
            : undefined,
        ),
      } as any,
      {
        signAsync: jest.fn(),
      } as any,
    );
  });

  it('rejects an incorrect current password', async () => {
    const currentHash = await bcrypt.hash('CurrentPass123', 12);
    database.user.findUnique.mockResolvedValue({
      id: 10,
      password: currentHash,
    });

    await expect(
      service.changePassword(
        10,
        'WrongPass123',
        'NewPass123',
      ),
    ).rejects.toThrow(UnauthorizedException);

    expect(database.user.update).not.toHaveBeenCalled();
  });

  it('rejects reusing the current password', async () => {
    const currentHash = await bcrypt.hash('CurrentPass123', 12);
    database.user.findUnique.mockResolvedValue({
      id: 10,
      password: currentHash,
    });

    await expect(
      service.changePassword(
        10,
        'CurrentPass123',
        'CurrentPass123',
      ),
    ).rejects.toThrow(BadRequestException);

    expect(database.user.update).not.toHaveBeenCalled();
  });

  it('verifies the current password and stores a new bcrypt hash', async () => {
    const currentHash = await bcrypt.hash('CurrentPass123', 12);
    database.user.findUnique.mockResolvedValue({
      id: 10,
      password: currentHash,
    });
    database.user.update.mockResolvedValue({ id: 10 });

    await expect(
      service.changePassword(
        10,
        'CurrentPass123',
        'NewPass123',
      ),
    ).resolves.toEqual({
      message: 'Password changed successfully',
    });

    expect(database.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 10 },
        data: {
          password: expect.any(String),
        },
      }),
    );

    const updatedHash =
      database.user.update.mock.calls[0][0].data.password;

    expect(updatedHash).not.toBe(currentHash);
    await expect(
      bcrypt.compare('NewPass123', updatedHash),
    ).resolves.toBe(true);
  });
});

describe('AuthService.getMe', () => {
  it('returns the birth date in the safe current-user response', async () => {
    const birthDate = new Date('1998-07-10T00:00:00.000Z');
    const database = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          id: 10,
          name: 'Volunteer',
          email: 'volunteer@example.com',
          phone: '9876543210',
          role: 'User',
          status: 'Approved',
          drivesCount: 1,
          address: 'Sambhajinagar',
          birthDate,
          createdAt: new Date('2026-01-01T00:00:00.000Z'),
        }),
      },
    };
    const service = new AuthService(
      database as any,
      {
        get: jest.fn((key: string) =>
          key === 'JWT_SECRET_KEY'
            ? 'unit-test-secret-key-that-is-at-least-32-characters'
            : undefined,
        ),
      } as any,
      { signAsync: jest.fn() } as any,
    );

    await expect(service.getMe(10)).resolves.toEqual(
      expect.objectContaining({
        birthDate,
      }),
    );

    expect(database.user.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          birthDate: true,
        }),
      }),
    );
  });
});
