import { CanActivate, ExecutionContext, ForbiddenException, INestApplication, NotFoundException, UnauthorizedException, ValidationPipe } from '@nestjs/common';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import request from 'supertest';
import { EventsController } from '../src/modules/events/events.controller';
import { EventsFeatureGuard } from '../src/modules/events/events-feature.guard';
import { EventsService } from '../src/modules/events/events.service';
import { IS_PUBLIC_KEY } from '../src/common/decorators/public.decorator';

const USER = { sub: '65b123456789012345678903', email: 'creator@example.org' };
const EVENT = {
  _id: '65b123456789012345678901', title: 'Community coding meetup',
  description: 'A practical coding session for beginners.',
  startsAt: '2027-01-10T09:00:00.000Z', endsAt: '2027-01-10T11:00:00.000Z',
  location: 'Garissa Learning Hub', isOnline: false, communityId: null,
  createdBy: USER.sub, createdAt: '2026-12-17T08:00:00.000Z',
};

class TestAccessGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}
  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(), context.getClass(),
    ]);
    if (isPublic) return true;
    const request = context.switchToHttp().getRequest();
    if (request.headers.authorization !== 'Bearer test-token') throw new UnauthorizedException();
    request.user = USER;
    return true;
  }
}

describe('Events HTTP e2e contract', () => {
  let app: INestApplication;
  let enabled = true;
  const service = {
    findAll: jest.fn().mockResolvedValue([EVENT]),
    findOne: jest.fn().mockResolvedValue(EVENT),
    create: jest.fn().mockResolvedValue(EVENT),
    update: jest.fn().mockResolvedValue(EVENT),
    remove: jest.fn().mockResolvedValue({ message: 'Event deleted successfully.' }),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [EventsController],
      providers: [
        { provide: EventsService, useValue: service },
        { provide: ConfigService, useValue: { get: (_key: string, fallback: string) => enabled ? 'true' : fallback } },
        EventsFeatureGuard,
        { provide: APP_GUARD, useClass: TestAccessGuard },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
  });
  afterAll(async () => app.close());
  beforeEach(() => { enabled = true; jest.clearAllMocks();
    service.findAll.mockResolvedValue([EVENT]); service.findOne.mockResolvedValue(EVENT);
    service.create.mockResolvedValue(EVENT); service.update.mockResolvedValue(EVENT);
    service.remove.mockResolvedValue({ message: 'Event deleted successfully.' });
  });

  it('publishes the canonical module manifest', async () => {
    const response = await request(app.getHttpServer()).get('/api/events/manifest').expect(200);
    expect(response.body).toEqual({ id: 'events', name: 'Events', path: '/events', featureFlag: 'ENABLE_EVENTS_MODULE', apiBasePath: '/api/events', version: 1 });
  });
  it('lists events and forwards the agreed search and community filters', async () => {
    const response = await request(app.getHttpServer()).get('/api/events?search=coding&communityId=65b123456789012345678902').expect(200);
    expect(response.body[0]).toMatchObject({ title: EVENT.title, startsAt: EVENT.startsAt });
    expect(service.findAll).toHaveBeenCalledWith(expect.objectContaining({ search: 'coding', communityId: '65b123456789012345678902' }));
  });
  it('returns an event by ID', async () => {
    await request(app.getHttpServer()).get(`/api/events/${EVENT._id}`).expect(200).expect(({ body }) => expect(body.title).toBe(EVENT.title));
    expect(service.findOne).toHaveBeenCalledWith(EVENT._id);
  });
  it('creates events with the authenticated principal rather than a body-supplied creator', async () => {
    const payload = { title: EVENT.title, description: EVENT.description, startsAt: EVENT.startsAt };
    await request(app.getHttpServer()).post('/api/events').set('Authorization', 'Bearer test-token').send(payload).expect(201);
    expect(service.create).toHaveBeenCalledWith(USER, expect.objectContaining({ title: EVENT.title }));
  });
  it('forwards update and delete actions with the authenticated principal', async () => {
    await request(app.getHttpServer()).patch(`/api/events/${EVENT._id}`).set('Authorization', 'Bearer test-token').send({ title: 'New title' }).expect(200);
    expect(service.update).toHaveBeenCalledWith(EVENT._id, USER, expect.objectContaining({ title: 'New title' }));
    await request(app.getHttpServer()).delete(`/api/events/${EVENT._id}`).set('Authorization', 'Bearer test-token').expect(200);
    expect(service.remove).toHaveBeenCalledWith(EVENT._id, USER);
  });
  it('rejects invalid DTOs at the HTTP boundary', async () => {
    await request(app.getHttpServer()).post('/api/events').set('Authorization', 'Bearer test-token')
      .send({ title: 'x', description: 'desc', startsAt: 'not-a-date' }).expect(400);
    await request(app.getHttpServer()).post('/api/events').set('Authorization', 'Bearer test-token')
      .send({ title: EVENT.title, description: EVENT.description, startsAt: EVENT.startsAt, createdBy: 'forged' }).expect(400);
  });
  it('maps creator-ownership and missing-record failures to the agreed HTTP statuses', async () => {
    service.update.mockRejectedValueOnce(new ForbiddenException('Only the event creator can change this event.'));
    await request(app.getHttpServer()).patch(`/api/events/${EVENT._id}`)
      .set('Authorization', 'Bearer test-token').send({ title: 'Not allowed' }).expect(403);
    service.findOne.mockRejectedValueOnce(new NotFoundException('Event not found.'));
    await request(app.getHttpServer()).get(`/api/events/${EVENT._id}`).expect(404);
  });
  it('requires authentication for write endpoints', async () => {
    await request(app.getHttpServer()).post('/api/events')
      .send({ title: EVENT.title, description: EVENT.description, startsAt: EVENT.startsAt }).expect(401);
  });
  it('hides all Events endpoints when the backend feature flag is off', async () => {
    enabled = false;
    await request(app.getHttpServer()).get('/api/events').expect(404);
  });
});
