import { User } from "@/models/user";
import { clearDatabase, closeDatabase, connect } from "../__mocks__/handler";
import {
  findOrCreateUser,
  toggleFavouritePodcast,
  addDownloadedEpisode,
  markPodcastSeen,
} from "@/serverActions/userActions";

const HISTORY_LIMIT = 50; // mirrors userActions

describe("User Functions", () => {
  beforeAll(async () => {
    await connect(); // Connect to in-memory MongoDB or your test DB
  });

  afterEach(async () => {
    await clearDatabase(); // Clear the DB after each test to start fresh
  });

  afterAll(async () => {
    await closeDatabase(); // Close the DB connection after all tests
  });

  test("toggleFavouritePodcast should toggle the favourited state", async () => {
    let localUser = await findOrCreateUser("user1");

    const podcastId = "podcast1";
    localUser = await toggleFavouritePodcast(localUser, podcastId, true);
    let updatedUser = await User.findOne({ email: "user1" });
    expect(localUser.info[0].favourited).toBe(true);
    expect(updatedUser.info[0].favourited).toBe(true);

    localUser = await toggleFavouritePodcast(localUser, podcastId, false);
    updatedUser = await User.findOne({ email: "user1" });
    expect(localUser.info[0].favourited).toBe(false);
    expect(updatedUser.info[0].favourited).toBe(false);
  });

  test("addDownloadedEpisode should add an episode to the podcast", async () => {
    let localUser = await findOrCreateUser("user2");

    const podcastId = "podcast2";
    const episodeId = "episode1";

    localUser = await addDownloadedEpisode(localUser, podcastId, episodeId);
    let updatedUser = await User.findOne({ email: "user2" });
    let updatedPodcastState = updatedUser.info.find(
      (podcast: any) => podcast.podcast_id === podcastId
    );
    expect(localUser.info[0].downloaded_episodes).toContain(episodeId);
    expect(updatedPodcastState.downloaded_episodes).toContain(episodeId);

    localUser = await addDownloadedEpisode(localUser, podcastId, episodeId);
    updatedUser = await User.findOne({ email: "user2" });
    updatedPodcastState = updatedUser.info.find(
      (podcast: any) => podcast.podcast_id === podcastId
    );
    expect(updatedPodcastState.downloaded_episodes).toContain(episodeId);
    expect(localUser.info[0].downloaded_episodes).toContain(episodeId);

    expect(updatedPodcastState.downloaded_episodes).toHaveLength(1);
    expect(localUser.info[0].downloaded_episodes).toHaveLength(1);
  });

  test("findOrCreateUser should create a new user state if not found", async () => {
    const user = await findOrCreateUser("user3");

    expect(user).toHaveProperty("email", "user3");
    expect(user.info).toHaveLength(0); // Initial state should be empty

    // Try to find the user again
    const user2 = await findOrCreateUser("user3");
    expect(user2).toEqual(user); // Should return the same user state as before
  });

  test("addDownloadedEpisode keeps every episode when downloads finish at once", async () => {
    const localUser = await findOrCreateUser("user4");
    const podcastId = "podcast4";
    const episodeIds = ["e1", "e2", "e3", "e4", "e5"];

    await Promise.all(
      episodeIds.map((episodeId) =>
        addDownloadedEpisode(localUser, podcastId, episodeId)
      )
    );

    const updatedUser = await User.findOne({ email: "user4" });
    const states = updatedUser.info.filter(
      (podcast: any) => podcast.podcast_id === podcastId
    );
    expect(states).toHaveLength(1);
    expect([...states[0].downloaded_episodes].sort()).toEqual(episodeIds);
  });

  test("favourite and download on the same podcast share one entry", async () => {
    const localUser = await findOrCreateUser("user5");
    await addDownloadedEpisode(localUser, "podcast5", "e1");
    const result = await toggleFavouritePodcast(localUser, "podcast5", true);
    expect(result.info).toHaveLength(1);
    expect(result.info[0].favourited).toBe(true);
    expect(result.info[0].downloaded_episodes).toEqual(["e1"]);
  });
  test("addDownloadedEpisode records history, capped and deduped in the set", async () => {
    let user = await findOrCreateUser("hist");
    await Promise.all([
      addDownloadedEpisode(user, "p", "e1", "One"),
      addDownloadedEpisode(user, "p", "e1", "One"),
      addDownloadedEpisode(user, "p", "e2", "Two"),
    ]);
    user = await findOrCreateUser("hist");
    expect(user.info).toHaveLength(1);
    expect([...user.info[0].downloaded_episodes].sort()).toEqual(["e1", "e2"]);
    expect(user.info[0].history).toHaveLength(3);

    for (let i = 0; i < HISTORY_LIMIT + 5; i += 1) {
      user = await addDownloadedEpisode(user, "p", `x${i}`, `X${i}`);
    }
    expect(user.info[0].history).toHaveLength(HISTORY_LIMIT);
    expect(user.info[0].history?.at(-1)?.episode_id).toBe(`x${HISTORY_LIMIT + 4}`);
  });

  test("markPodcastSeen sets last_seen_at and keeps other state", async () => {
    let user = await findOrCreateUser("seen");
    user = await toggleFavouritePodcast(user, "p", true);
    const at = new Date("2026-12-03T10:00:00Z");
    user = await markPodcastSeen(user, "p", at);
    expect(user.info[0].favourited).toBe(true);
    expect(new Date(user.info[0].last_seen_at as unknown as string).toISOString()).toBe(at.toISOString());

    user = await markPodcastSeen(user, "new-podcast", at);
    expect(user.info).toHaveLength(2);
  });
});
