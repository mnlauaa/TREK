import { CollectionsModule } from '../../../src/nest/collections/collections.module';
import { CollectionsService } from '../../../src/nest/collections/collections.service';
import { createSnapshotTestDb } from '../../helpers/db-mock';
import { makePlace } from '../../helpers/factories/places';
import { makeTrip } from '../../helpers/factories/trips';
import { makeUser } from '../../helpers/factories/users';
import { createTestModule, type TestModule } from '../../helpers/test-module';
import { MikroORM } from '@mikro-orm/core';

import { afterAll, beforeAll, expect, it } from 'vitest';

const db = createSnapshotTestDb();
let testModule: TestModule;

beforeAll(async () => {
  testModule = await createTestModule({ db, imports: [CollectionsModule] });
});

afterAll(async () => {
  await testModule.close();
  db.close();
});

it.each(['google_place_id', 'google_ftid', 'osm_id'] as const)(
  'setStatusFromTrip finds an independently saved place by %s',
  async (field) => {
    const orm = testModule.get(MikroORM);
    const service = testModule.get(CollectionsService);
    const { user } = await makeUser(orm);
    const trip = await makeTrip(orm, user.id);
    const providerId = { [field]: 'museum-123' };
    const source = await makePlace(orm, trip.id, { name: 'Trip museum', ...providerId });
    const list = await service.createCollection(user.id, { name: 'Museums' });
    await service.savePlace(user.id, { collection_id: list.id, name: 'Saved museum', ...providerId });
    await service.savePlace(user.id, { collection_id: list.id, name: 'Another museum' });

    expect(await service.setStatusFromTrip(user.id, trip.id, [source.id], 'visited')).toEqual({
      updated: 1,
      places: 1,
    });
    const { places } = await service.getCollection(user.id, list.id);
    expect(places.map(({ name, status }) => [name, status])).toEqual([
      ['Saved museum', 'visited'],
      ['Another museum', 'idea'],
    ]);
  },
);
