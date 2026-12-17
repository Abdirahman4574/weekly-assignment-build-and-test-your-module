import { CanActivate, ExecutionContext, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class EventsFeatureGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(_context: ExecutionContext): boolean {
    const enabled = this.config.get<string>('ENABLE_EVENTS_MODULE', 'false').toLowerCase() === 'true';
    if (!enabled) throw new NotFoundException('The Events module is not enabled.');
    return true;
  }
}
