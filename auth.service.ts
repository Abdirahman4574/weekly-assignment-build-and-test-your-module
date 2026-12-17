import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { createHash, timingSafeEqual } from 'crypto';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { User, UserDocument } from '../users/schemas/user.schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

interface AccessPayload {
  sub: string;
  email: string;
  tokenUse: 'access';
}

interface RefreshPayload {
  sub: string;
  email: string;
  tokenUse: 'refresh';
}

@Injectable()
export class AuthService {
  private readonly accessSecret: string;
  private readonly refreshSecret: string;

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly jwtService: JwtService,
    config: ConfigService,
  ) {
    this.accessSecret = config.get<string>('JWT_ACCESS_SECRET', '');
    this.refreshSecret = config.get<string>('JWT_REFRESH_SECRET', '');

    if (this.accessSecret.length < 32 || this.refreshSecret.length < 32) {
      throw new Error(
        'JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must each be at least 32 characters.',
      );
    }
    if (this.accessSecret === this.refreshSecret) {
      throw new Error('Access and refresh JWT secrets must be different.');
    }
  }

  async register(dto: RegisterDto) {
    this.assertBcryptPasswordLength(dto.password);
    const email = dto.email.toLowerCase().trim();
    const passwordHash = await bcrypt.hash(dto.password, 12);

    let user: UserDocument;
    try {
      user = await this.userModel.create({
        email,
        passwordHash,
        profile: dto.displayName ? { displayName: dto.displayName } : {},
        skills: [],
      });
    } catch (error: any) {
      if (error?.code === 11000) {
        throw new ConflictException('An account with this email already exists.');
      }
      throw error;
    }

    const tokens = await this.issueTokenPair(user);
    await this.userModel.updateOne(
      { _id: user._id },
      { $set: { refreshTokenHash: this.hashToken(tokens.refreshToken) } },
    );

    return {
      accessToken: tokens.accessToken,
      user: this.safeUser(user),
      refreshToken: tokens.refreshToken,
    };
  }

  async login(dto: LoginDto) {
    this.assertBcryptPasswordLength(dto.password);
    const user = await this.userModel
      .findOne({ email: dto.email.toLowerCase().trim() })
      .select('+passwordHash +refreshTokenHash')
      .exec();

    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Email or password is incorrect.');
    }

    const tokens = await this.issueTokenPair(user);
    await this.userModel.updateOne(
      { _id: user._id },
      { $set: { refreshTokenHash: this.hashToken(tokens.refreshToken) } },
    );

    return {
      accessToken: tokens.accessToken,
      user: this.safeUser(user),
      refreshToken: tokens.refreshToken,
    };
  }

  async refresh(rawRefreshToken: string) {
    if (!rawRefreshToken) throw new UnauthorizedException('Refresh token is missing.');

    let payload: RefreshPayload;
    try {
      payload = await this.jwtService.verifyAsync<RefreshPayload>(rawRefreshToken, {
        secret: this.refreshSecret,
      });
    } catch {
      throw new UnauthorizedException('Refresh token is invalid or expired.');
    }

    if (payload.tokenUse !== 'refresh' || !payload.sub) {
      throw new UnauthorizedException('Invalid refresh token.');
    }

    const oldHash = this.hashToken(rawRefreshToken);
    const user = await this.userModel
      .findById(payload.sub)
      .select('+refreshTokenHash')
      .exec();

    if (!user?.refreshTokenHash || !this.safeHashEquals(user.refreshTokenHash, oldHash)) {
      throw new UnauthorizedException('Refresh token has been rotated or revoked.');
    }

    const tokens = await this.issueTokenPair(user);
    const newHash = this.hashToken(tokens.refreshToken);

    // Compare-and-swap prevents two requests from successfully rotating the same token.
    const update = await this.userModel.updateOne(
      { _id: user._id, refreshTokenHash: oldHash },
      { $set: { refreshTokenHash: newHash } },
    );

    if (update.modifiedCount !== 1) {
      throw new UnauthorizedException('Refresh token has already been used.');
    }

    return {
      accessToken: tokens.accessToken,
      user: this.safeUser(user),
      refreshToken: tokens.refreshToken,
    };
  }

  async logout(rawRefreshToken?: string) {
    if (!rawRefreshToken) return;

    try {
      const payload = await this.jwtService.verifyAsync<RefreshPayload>(rawRefreshToken, {
        secret: this.refreshSecret,
      });
      if (payload.tokenUse !== 'refresh' || !payload.sub) return;

      await this.userModel.updateOne(
        {
          _id: payload.sub,
          refreshTokenHash: this.hashToken(rawRefreshToken),
        },
        { $set: { refreshTokenHash: null } },
      );
    } catch {
      // Logout is idempotent: clear the browser cookie even if its token has expired.
    }
  }

  private async issueTokenPair(user: UserDocument) {
    const base = { sub: user._id.toString(), email: user.email };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        { ...base, tokenUse: 'access' } satisfies AccessPayload,
        { secret: this.accessSecret, expiresIn: '15m' },
      ),
      this.jwtService.signAsync(
        { ...base, tokenUse: 'refresh' } satisfies RefreshPayload,
        { secret: this.refreshSecret, expiresIn: '7d' },
      ),
    ]);

    return { accessToken, refreshToken };
  }

  private assertBcryptPasswordLength(password: string) {
    if (Buffer.byteLength(password, 'utf8') > 72) {
      throw new BadRequestException('Password must not exceed 72 UTF-8 bytes.');
    }
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private safeHashEquals(storedHash: string, presentedHash: string): boolean {
    const stored = Buffer.from(storedHash, 'hex');
    const presented = Buffer.from(presentedHash, 'hex');
    return stored.length === presented.length && timingSafeEqual(stored, presented);
  }

  private safeUser(user: UserDocument) {
    return {
      id: user._id.toString(),
      email: user.email,
      profile: user.profile,
      skills: user.skills,
      createdAt: user.get('createdAt'),
      updatedAt: user.get('updatedAt'),
    };
  }
}
