import { InferSchemaType, Schema, Document, models, model } from 'mongoose';

// One finished download, kept so the library can show recent activity.
export const downloadRecordSchema = new Schema(
  {
    episode_id: { type: Schema.Types.String, required: true },
    title: { type: Schema.Types.String },
    downloaded_at: { type: Schema.Types.Date, required: true },
  },
  { _id: false, strict: true },
);

export const podcastStateSchema = new Schema(
  {
    podcast_id: { type: Schema.Types.String, required: true, unique: true },
    favourited: { type: Schema.Types.Boolean },
    downloaded_episodes: { type: [Schema.Types.String] },
    // When the user last opened this podcast: drives the "new" badge.
    last_seen_at: { type: Schema.Types.Date },
    history: { type: [downloadRecordSchema], default: undefined },
  },
  { strict: true },
);

export type PodcastStateType = InferSchemaType<typeof podcastStateSchema>;

export type PodcastStateDocument = PodcastStateType & Document;

export const PodcastState =
  models?.PodcastState ||
  model<PodcastStateDocument>('PodcastState', podcastStateSchema);
