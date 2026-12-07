import { sql } from 'drizzle-orm';
import {
  check,
  index,
  pgTable,
  smallint,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const callRooms = pgTable(
  'call_rooms',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    livekitRoomName: varchar('livekit_room_name', { length: 100 }).notNull().unique(),
    title: varchar('title', { length: 100 }).notNull(),
    maxParticipants: smallint('max_participants').notNull().default(10),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      'call_rooms_max_participants_check',
      sql`${table.maxParticipants} BETWEEN 2 AND 10`,
    ),
    index('call_rooms_created_at_idx').on(table.createdAt),
  ],
);

export type CallRoom = typeof callRooms.$inferSelect;
