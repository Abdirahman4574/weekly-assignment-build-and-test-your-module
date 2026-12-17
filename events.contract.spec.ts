import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { EventsController } from '../src/modules/events/events.controller';
import { EventsFeatureGuard } from '../src/modules/events/events-feature.guard';
import { EventsService } from '../src/modules/events/events.service';

const sampleEvent = {
  _id: '65b123456789012345678901',
  title: 'Community coding meetup',
  description: 'A practical coding session for beginners.',
  startsAt: '2027-01-10T09:00:00.000Z',
  endsAt: null,
  location: 'Garissa Learning Hub',
  isOnline: false,
  communityId: null,
  createdBy: '65b123456789012345678902',
  createdAt: '2026-12-17T08:00:00.000Z',
};

describe('Events API contract', () => {
  let app: INestApplication;
  const eventsService = {
    findAll: jest.fn().mockResolvedValue([sampleEvent]),
    findOne: jest.fn().mockResolvedValue(sampleEvent),
    create: jest.fn().mockResolvedValue(sampleEvent),
    update: jest.fn().mockResolvedValue(sampleEvent),
    remove: jest.fn().mockResolvedValue({ message: 'Event deleted successfully.' }),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [EventsController],
      providers: [
        { provide: EventsService, useValue: eventsService },
        { provide: EventsFeatureGuard, useValue: { canActivate: () => true } },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.use((req: any, _res: any, next: () => void) => {
      req.user = { sub: '65b123456789012345678902', email: 'organiser@example.org' };
      next();
    });
    await app.init();
  });

  afterAll(async () => app.close());

  it('publishes the module manifest contract', async () => {
    const response = await request(app.getHttpServer()).get('/api/events/manifest').expect(200);
    expect(response.body).toMatchObject({
      id: 'events', name: 'Events', path: '/events',
      featureFlag: 'ENABLE_EVENTS_MODULE', apiBasePath: '/api/events', version: 1,
    });
  });

  it('returns event list records with the documented fields', async () => {
    const response = await request(app.getHttpServer()).get('/api/events?search=coding').expect(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body[0]).toMatchObject({
      _id: expect.any(String), title: expect.any(String), description: expect.any(String),
      startsAt: expect.any(String), isOnline: expect.any(Boolean),
    });
    expect(eventsService.findAll).toHaveBeenCalledWith(expect.objectContaining({ search: 'coding' }));
  });

  it('creates an event using the authenticated user and the create-event contract', async () => {
    const payload = {
      title: 'Community coding meetup',
      description: 'A practical coding session for beginners.',
      startsAt: '2027-01-10T09:00:00.000Z',
      location: 'Garissa Learning Hub',
      isOnline: false,
    };
    const response = await request(app.getHttpServer()).post('/api/events').send(payload).expect(201);
    expect(response.body).toMatchObject({ title: payload.title, startsAt: payload.startsAt });
    expect(eventsService.create).toHaveBeenCalledWith(
      { sub: '65b123456789012345678902', email: 'organiser@example.org' },
      expect.objectContaining(payload),
    );
  });
});
