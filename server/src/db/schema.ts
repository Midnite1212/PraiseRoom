import { SQL, sql } from 'drizzle-orm';
import {
  AnyPgColumn,
  boolean,
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

import { ACCESS_TYPES, DEFAULT_ACCESS_TYPE } from '../policies/permissions.config';

const MAJOR_KEYS = [
  'A',
  'A#',
  'Bb',
  'B',
  'C',
  'C#',
  'Db',
  'D',
  'D#',
  'Eb',
  'E',
  'F',
  'F#',
  'Gb',
  'G',
  'G#',
  'Ab',
] as const;

export const SETLIST_SONG_NOTE_MAX_LENGTH = 80;

export const SONG_CREDITS_MAX_LENGTH = 500;

export const MUSIC_KEYS = [...MAJOR_KEYS, ...MAJOR_KEYS.map((key) => `${key}m` as const)];

export const SONG_THEMES = [
  'Attributes of God',
  'Declaration (Victorious/Kingdom)',
  'Call to Worship',
  'Celebration',
  'Church / Unity',
  'Dependence',
  'Freedom / Overcoming Sin',
  "God's Faithfulness",
  "God's Presence",
  'Holiness / Purity',
  'Holy Spirit',
  'Hope',
  'Intimacy / Love for God',
  'Missions / Evangelism',
  'Obedience / Trust',
  'Prayer',
  'Purpose/Destiny',
  'Repentance',
  'Resurrection',
  'Surrender / Sacrifice',
  'Thankfulness/Gratitude',
  'The Cross',
  'Worship / Adoration / Praise',
] as const;

const sqlLiteral = (value: string): SQL => sql.raw(`'${value.replace(/'/g, "''")}'`);

const isObjectIdHex = (column: AnyPgColumn): SQL => sql`${column} ~ '^[0-9a-f]{24}$'`;

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
};

// generate_url_key() is created in migration 0007_url_keys.sql.
const urlKey = (table: string) =>
  text('url_key')
    .notNull()
    .default(sql`generate_url_key()`)
    .unique(`${table}_url_key_unique`);

export const songs = pgTable(
  'songs',
  {
    id: text('id').primaryKey(),
    urlKey: urlKey('songs'),
    title: text('title').notNull(),
    tempo: text('tempo')
      .array()
      .notNull()
      .default(sql`'{}'`),
    originalKey: text('original_key').notNull(),
    recommendedKeys: text('recommended_keys')
      .array()
      .notNull()
      .default(sql`'{}'`),
    themes: text('themes')
      .array()
      .notNull()
      .default(sql`'{}'`),
    artist: text('artist').notNull(),
    year: text('year'),
    capo: smallint('capo'),
    credits: text('credits'),
    spotifyTrackId: text('spotify_track_id'),
    code: text('code'),
    createdBy: text('created_by'),
    lastUpdatedBy: text('last_updated_by'),
    timeSignature: text('time_signature')
      .array()
      .notNull()
      .default(sql`'{}'`),
    isVerified: boolean('is_verified').notNull().default(false),
    chordLyrics: text('chord_lyrics').notNull(),
    simplifiedChordLyrics: text('simplified_chord_lyrics'),
    isDeleted: boolean('is_deleted').notNull().default(false),
    ...timestamps,
  },
  (table) => [
    check('songs_id_object_id', isObjectIdHex(table.id)),
    check(
      'songs_credits_length',
      sql`char_length(${table.credits}) <= ${sql.raw(String(SONG_CREDITS_MAX_LENGTH))}`
    ),
    check('songs_spotify_track_id_format', sql`${table.spotifyTrackId} ~ '^[A-Za-z0-9]{22}$'`),
    check(
      'songs_themes_known',
      sql`${table.themes} <@ array[${sql.join(SONG_THEMES.map(sqlLiteral), sql`, `)}]::text[]`
    ),
  ]
);

export const setlists = pgTable(
  'setlists',
  {
    id: text('id').primaryKey(),
    urlKey: urlKey('setlists'),
    name: text('name').notNull(),
    date: timestamp('date', { withTimezone: true }),
    createdBy: text('created_by'),
    lastUpdatedBy: text('last_updated_by'),
    publicLink: text('public_link').unique('setlists_public_link_unique'),
    isDeleted: boolean('is_deleted').notNull().default(false),
    ...timestamps,
  },
  (table) => [
    check('setlists_id_object_id', isObjectIdHex(table.id)),
    index('setlists_created_by_idx').on(table.createdBy),
  ]
);

export const setlistSongs = pgTable(
  'setlist_songs',
  {
    setlistId: text('setlist_id')
      .notNull()
      .references(() => setlists.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    songId: text('song_id')
      .notNull()
      .references(() => songs.id),
    note: text('note'),
  },
  (table) => [
    primaryKey({ columns: [table.setlistId, table.position] }),
    index('setlist_songs_song_id_idx').on(table.songId),
    check(
      'setlist_songs_note_length',
      sql`char_length(${table.note}) <= ${sql.raw(String(SETLIST_SONG_NOTE_MAX_LENGTH))}`
    ),
  ]
);

export const setlistSongKeys = pgTable(
  'setlist_song_keys',
  {
    setlistId: text('setlist_id')
      .notNull()
      .references(() => setlists.id, { onDelete: 'cascade' }),
    songId: text('song_id')
      .notNull()
      .references(() => songs.id),
    key: text('key').notNull(),
    position: integer('position').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.setlistId, table.songId] }),
    index('setlist_song_keys_song_id_idx').on(table.songId),
    check(
      'setlist_song_keys_key_music_key',
      sql`${table.key} in (${sql.join(
        MUSIC_KEYS.map((musicKey) => sql.raw(`'${musicKey}'`)),
        sql`, `
      )})`
    ),
  ]
);

export const groups = pgTable(
  'groups',
  {
    id: text('id').primaryKey(),
    urlKey: urlKey('groups'),
    groupName: text('group_name').notNull(),
    createdBy: text('created_by'),
    lastUpdatedBy: text('last_updated_by'),
    inviteToken: text('invite_token').unique('groups_invite_token_unique'),
    isDeleted: boolean('is_deleted').notNull().default(false),
    ...timestamps,
  },
  (table) => [check('groups_id_object_id', isObjectIdHex(table.id))]
);

export const groupSetlists = pgTable(
  'group_setlists',
  {
    groupId: text('group_id')
      .notNull()
      .references(() => groups.id, { onDelete: 'cascade' }),
    setlistId: text('setlist_id')
      .notNull()
      .references(() => setlists.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.groupId, table.setlistId] }),
    index('group_setlists_setlist_id_idx').on(table.setlistId),
  ]
);

export const ownerships = pgTable(
  'ownerships',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().unique('ownerships_user_id_unique'),
    fullName: text('full_name').notNull(),
    accessType: text('access_type').notNull().default(DEFAULT_ACCESS_TYPE),
    isDeleted: boolean('is_deleted').notNull().default(false),
    ...timestamps,
  },
  (table) => [
    check('ownerships_id_object_id', isObjectIdHex(table.id)),
    check(
      'ownerships_access_type_known',
      sql`${table.accessType} in (${sql.join(
        ACCESS_TYPES.map((accessType) => sql.raw(`'${accessType}'`)),
        sql`, `
      )})`
    ),
  ]
);

const ownershipEntryColumns = {
  ownershipId: text('ownership_id')
    .notNull()
    .references(() => ownerships.id, { onDelete: 'cascade' }),
  position: integer('position').notNull(),
  entryName: text('entry_name'),
  entryCreatedAt: text('entry_created_at'),
};

export const ownershipSetlists = pgTable(
  'ownership_setlists',
  {
    ...ownershipEntryColumns,
    setlistId: text('setlist_id'),
  },
  (table) => [primaryKey({ columns: [table.ownershipId, table.position] })]
);

export const ownershipGroups = pgTable(
  'ownership_groups',
  {
    ...ownershipEntryColumns,
    groupId: text('group_id'),
  },
  (table) => [
    primaryKey({ columns: [table.ownershipId, table.position] }),
    index('ownership_groups_group_id_idx').on(table.groupId),
  ]
);
