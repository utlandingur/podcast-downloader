'use server';
import { connectToDatabase } from '@/lib/db';
import { UserDocument, User, type PlainUserType } from '@/models/user';
import { Document } from 'mongoose';

/**
 * Updates one podcast's state with an atomic operator, creating the podcast
 * entry if it doesn't exist yet. Atomic updates mean two downloads finishing at
 * the same time can't overwrite each other (the old hydrate + save did).
 */
const updatePodcastState = async (
  email: string,
  podcastId: string,
  existingUpdate: Record<string, unknown>,
  newEntry: Record<string, unknown>,
): Promise<PlainUserType> => {
  await connectToDatabase();

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const existing = await User.updateOne(
      { email, 'info.podcast_id': podcastId },
      existingUpdate,
    );
    if (existing.matchedCount > 0) break;

    const created = await User.updateOne(
      { email, 'info.podcast_id': { $ne: podcastId } },
      { $push: { info: { podcast_id: podcastId, ...newEntry } } },
    );
    if (created.matchedCount > 0) break;
    // Another request created the entry between our two updates: retry once.
  }

  const userDoc: UserDocument | null = await User.findOne({ email });
  if (!userDoc) throw new Error('User not found');
  return toPlainObject(userDoc);
};

export const toggleFavouritePodcast = async (
  user: PlainUserType,
  podcastId: string,
  favourited: boolean,
): Promise<PlainUserType> =>
  updatePodcastState(
    user.email,
    podcastId,
    { $set: { 'info.$.favourited': favourited } },
    { favourited, downloaded_episodes: [] },
  );

// Recent downloads kept per podcast; older records drop off.
export const HISTORY_LIMIT = 50;

export const addDownloadedEpisode = async (
  user: PlainUserType,
  podcastId: string,
  episodeId: string,
  title?: string,
  at: Date = new Date(),
): Promise<PlainUserType> => {
  const record = { episode_id: episodeId, title, downloaded_at: at };
  return updatePodcastState(
    user.email,
    podcastId,
    {
      $addToSet: { 'info.$.downloaded_episodes': episodeId },
      $push: {
        'info.$.history': { $each: [record], $slice: -HISTORY_LIMIT },
      },
    },
    { downloaded_episodes: [episodeId], history: [record] },
  );
};

export const markPodcastSeen = async (
  user: PlainUserType,
  podcastId: string,
  at: Date = new Date(),
): Promise<PlainUserType> =>
  updatePodcastState(
    user.email,
    podcastId,
    { $set: { 'info.$.last_seen_at': at } },
    { downloaded_episodes: [], last_seen_at: at },
  );

export const findOrCreateUser = async (
  email: string,
): Promise<PlainUserType> => {
  await connectToDatabase();
  const foundUser: PlainUserType | null = await findUserByEmail(email);
  if (foundUser) {
    return foundUser;
  }
  const user: PlainUserType = await createUser(email);
  return user;
};

const createUser = async (email: string): Promise<PlainUserType> => {
  try {
    const user: UserDocument = await User.create({ email, info: [] });
    return toPlainObject(user);
  } catch (error) {
    console.error('Error creating user:', error);
    throw new Error('Error creating user');
  }
};

const findUserByEmail = async (
  email: string,
): Promise<PlainUserType | null> => {
  try {
    const user: UserDocument | null = await User.findOne({
      email,
    });
    if (!user) {
      return null;
    }
    return toPlainObject(user);
  } catch (error) {
    console.error('Error finding user:', error);
    throw new Error('Error finding user');
  }
};

const toPlainObject = <T extends Document>(doc: T) =>
  JSON.parse(JSON.stringify(doc));
