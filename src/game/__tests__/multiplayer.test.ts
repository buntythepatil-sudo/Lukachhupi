import http from 'node:http';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WebSocket, WebSocketServer } from 'ws';
import { createMultiplayerHub } from '../../../server.ts';
import { mintFirestoreSessionToken } from '../../server/firestoreAccountService';
import type {
  ClientToServerMessage,
  MultiplayerRoomSnapshot,
  ServerToClientMessage,
} from '../multiplayerTypes';
import {
  lerpShortestAngle,
  RemotePlayerInterpolator,
} from '../remoteInterpolation';
import type { CharacterCustomization } from '../types';

function makeCustomization(name: string): CharacterCustomization {
  return {
    presetId: 'raju',
    name,
    outfitStyle: 'shirt_shorts',
    outfitColor: 0xc9522e,
    accessory: 'none',
  };
}

class TestWsClient {
  public readonly ws: WebSocket;
  public readonly messages: ServerToClientMessage[] = [];
  private waiters: Array<{
    predicate: (msg: ServerToClientMessage) => boolean;
    resolve: (msg: ServerToClientMessage) => void;
    reject: (err: Error) => void;
    timer: ReturnType<typeof setTimeout>;
  }> = [];
  private readIndex = 0;

  constructor(ws: WebSocket) {
    this.ws = ws;
    ws.on('message', (raw) => {
      const msg = JSON.parse(String(raw)) as ServerToClientMessage;
      this.messages.push(msg);
      this.flushWaiters();
    });
  }

  private flushWaiters(): void {
    while (this.readIndex < this.messages.length && this.waiters.length > 0) {
      const msg = this.messages[this.readIndex];
      const matchIdx = this.waiters.findIndex((w) => w.predicate(msg));
      if (matchIdx === -1) {
        this.readIndex += 1;
        continue;
      }
      const [waiter] = this.waiters.splice(matchIdx, 1);
      clearTimeout(waiter.timer);
      this.readIndex += 1;
      waiter.resolve(msg);
    }
  }

  public send(msg: ClientToServerMessage): void {
    this.ws.send(JSON.stringify(msg));
  }

  public nextMessage(
    predicate: (msg: ServerToClientMessage) => boolean,
    timeoutMs = 2500,
  ): Promise<ServerToClientMessage> {
    // Check unread backlog first
    for (let i = this.readIndex; i < this.messages.length; i++) {
      const msg = this.messages[i];
      if (predicate(msg)) {
        this.readIndex = i + 1;
        return Promise.resolve(msg);
      }
    }

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const idx = this.waiters.findIndex((w) => w.resolve === resolve);
        if (idx !== -1) this.waiters.splice(idx, 1);
        reject(
          new Error(
            `Timed out waiting for WS message. Received: ${JSON.stringify(
              this.messages.map((m) => m.type),
            )}`,
          ),
        );
      }, timeoutMs);
      this.waiters.push({ predicate, resolve, reject, timer });
    });
  }

  public close(): Promise<void> {
    if (
      this.ws.readyState === WebSocket.CLOSED ||
      this.ws.readyState === WebSocket.CLOSING
    ) {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this.ws.once('close', () => resolve());
      this.ws.close();
    });
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

describe('Real-Time Multiplayer Server & Synchronization Integration', () => {
  let server: http.Server;
  let wss: WebSocketServer;
  let hub: ReturnType<typeof createMultiplayerHub>;
  let wsUrl: string;
  let openClients: TestWsClient[] = [];

  async function connectClient(): Promise<TestWsClient> {
    const ws = new WebSocket(wsUrl);
    await new Promise<void>((resolve, reject) => {
      ws.once('open', () => resolve());
      ws.once('error', reject);
    });
    const client = new TestWsClient(ws);
    openClients.push(client);
    return client;
  }

  async function createHostedRoom(
    hostName: string,
    opts?: { passcode?: string; clientSessionId?: string; levelId?: number },
  ): Promise<{
    client: TestWsClient;
    room: MultiplayerRoomSnapshot;
    playerId: string;
    reconnectToken: string;
  }> {
    const client = await connectClient();
    client.send({
      type: 'create_room',
      customization: makeCustomization(hostName),
      unlockedLevel: 15,
      levelId: opts?.levelId ?? 1,
      passcode: opts?.passcode,
      clientSessionId: opts?.clientSessionId,
    });
    const joined = await client.nextMessage((m) => m.type === 'room_joined');
    return {
      client,
      room: joined.room!,
      playerId: joined.playerId!,
      reconnectToken: joined.reconnectToken!,
    };
  }

  async function joinExistingRoom(
    roomCode: string,
    name: string,
    opts?: { passcode?: string; clientSessionId?: string },
  ): Promise<{
    client: TestWsClient;
    room: MultiplayerRoomSnapshot;
    playerId: string;
    reconnectToken: string;
  }> {
    const client = await connectClient();
    client.send({
      type: 'join_room',
      roomCode,
      customization: makeCustomization(name),
      passcode: opts?.passcode,
      clientSessionId: opts?.clientSessionId,
    });
    const joined = await client.nextMessage((m) => m.type === 'room_joined');
    return {
      client,
      room: joined.room!,
      playerId: joined.playerId!,
      reconnectToken: joined.reconnectToken!,
    };
  }

  beforeEach(async () => {
    openClients = [];
    server = http.createServer();
    wss = new WebSocketServer({ server, path: '/ws/multiplayer' });
    hub = createMultiplayerHub(wss, {
      headstartSeconds: 0.25,
      matchDurationSeconds: 60,
      lobbyDisconnectGraceMs: 200,
      matchDisconnectGraceMs: 320,
      tickIntervalMs: 25,
      fullSyncIntervalMs: 140,
      minVerifiedOnlineMatchMs: 0,
    });
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address();
    if (!addr || typeof addr === 'string') {
      throw new Error('Failed to bind ephemeral port');
    }
    wsUrl = `ws://127.0.0.1:${addr.port}/ws/multiplayer`;
  });

  afterEach(async () => {
    await Promise.all(openClients.map((c) => c.close()));
    hub.dispose();
    await new Promise<void>((resolve) => wss.close(() => resolve()));
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('supports up to 10 players per room and rejects the 11th player cleanly', async () => {
    const host = await createHostedRoom('Player1');
    const roomCode = host.room.code;

    for (let i = 2; i <= 10; i++) {
      const joined = await joinExistingRoom(roomCode, `Player${i}`);
      expect(joined.room.players).toHaveLength(i);
    }

    const eleventh = await connectClient();
    eleventh.send({
      type: 'join_room',
      roomCode,
      customization: makeCustomization('Player11'),
    });
    const err = await eleventh.nextMessage((m) => m.type === 'error');
    expect(err.message).toMatch(/full/i);
    expect(hub.rooms.get(roomCode)?.players.size).toBe(10);
  });

  it('enforces private room PINs, host-only locks, and join brute-force rate limiting', async () => {
    const host = await createHostedRoom('HostA', { passcode: '9519' });
    expect(host.room.hasPasscode).toBe(true);
    expect(JSON.stringify(host.room)).not.toContain('9519');

    // Missing PIN rejected
    const outsider = await connectClient();
    outsider.send({
      type: 'join_room',
      roomCode: host.room.code,
      customization: makeCustomization('Outsider'),
    });
    const missingPinErr = await outsider.nextMessage((m) => m.type === 'error');
    expect(missingPinErr.message).toMatch(/PIN/i);

    // Wrong PIN rejected
    outsider.send({
      type: 'join_room',
      roomCode: host.room.code,
      customization: makeCustomization('Outsider'),
      passcode: '0000',
    });
    const wrongPinErr = await outsider.nextMessage((m) => m.type === 'error');
    expect(wrongPinErr.message).toMatch(/incorrect/i);

    // Correct PIN succeeds
    const friend = await joinExistingRoom(host.room.code, 'FriendB', {
      passcode: '9519',
    });
    expect(friend.room.players).toHaveLength(2);

    // Non-host cannot lock room
    friend.client.send({ type: 'toggle_room_lock', locked: true });
    const nonHostErr = await friend.client.nextMessage((m) => m.type === 'error');
    expect(nonHostErr.message).toMatch(/only the room host/i);

    // Host locks room -> new player with valid PIN is blocked
    host.client.send({ type: 'toggle_room_lock', locked: true });
    const lockedState = await host.client.nextMessage(
      (m) => m.type === 'room_state' && m.room?.isLocked === true,
    );
    expect(lockedState.room?.isLocked).toBe(true);

    const latecomer = await connectClient();
    latecomer.send({
      type: 'join_room',
      roomCode: host.room.code,
      customization: makeCustomization('Latecomer'),
      passcode: '9519',
    });
    const lockedErr = await latecomer.nextMessage((m) => m.type === 'error');
    expect(lockedErr.message).toMatch(/locked/i);

    // Brute-force join rate limiter triggers after 6 failed attempts
    const bruteClient = await connectClient();
    let gotRateLimited = false;
    for (let i = 0; i < 8; i++) {
      bruteClient.send({
        type: 'join_room',
        roomCode: 'ZZZZ99',
        customization: makeCustomization('Brute'),
      });
      const err = await bruteClient.nextMessage((m) => m.type === 'error');
      if (err.message && /too many/i.test(err.message)) {
        gotRateLimited = true;
        break;
      }
    }
    expect(gotRateLimited).toBe(true);
  });

  it('synchronizes movement, rotation, animations, ping RTT, and clamps impossible teleports', async () => {
    const host = await createHostedRoom('Raju');
    const guest = await joinExistingRoom(host.room.code, 'Meena');

    // Ping/pong echoes clientSentAt & serverTime
    const sentAt = Date.now();
    host.client.send({ type: 'ping', clientSentAt: sentAt });
    const pong = await host.client.nextMessage((m) => m.type === 'pong');
    expect(pong.clientSentAt).toBe(sentAt);
    expect(typeof pong.serverTime).toBe('number');

    // Start match
    host.client.send({ type: 'start_match' });
    const hostPlaying = await host.client.nextMessage(
      (m) => m.type === 'room_state' && m.room?.phase === 'playing',
    );
    await guest.client.nextMessage(
      (m) => m.type === 'room_state' && m.room?.phase === 'playing',
    );

    const hiderClient =
      hostPlaying.room!.players.find((p) => p.role === 'hider')!.id ===
      host.playerId
        ? host
        : guest;
    const observerClient =
      hiderClient.playerId === host.playerId ? guest : host;

    const initialHider = hostPlaying.room!.players.find(
      (p) => p.id === hiderClient.playerId,
    )!;

    // Normal short move syncs smoothly with animation + serverTime
    const targetX = initialHider.x + 1.0;
    const targetZ = initialHider.z + 0.6;
    hiderClient.client.send({
      type: 'player_state',
      state: {
        x: targetX,
        y: 0,
        z: targetZ,
        rotY: 1.25,
        moveSpeed: 4.5,
        isHiding: true,
        animState: 'hide_cover',
        expression: 'fear',
      },
    });

    const posUpdate = await observerClient.client.nextMessage(
      (m) =>
        m.type === 'player_positions' &&
        Boolean(
          m.positions?.some(
            (p) =>
              p.id === hiderClient.playerId &&
              Math.abs(p.x - targetX) < 0.05 &&
              p.animState === 'hide_cover',
          ),
        ),
    );
    expect(typeof posUpdate.serverTime).toBe('number');
    const synced = posUpdate.positions!.find(
      (p) => p.id === hiderClient.playerId,
    )!;
    expect(synced.isHiding).toBe(true);
    expect(synced.rotY).toBeCloseTo(1.25, 2);

    // Extreme instant teleport across map should be clamped by server anti-teleport
    hiderClient.client.send({
      type: 'player_state',
      state: {
        x: targetX + 45,
        y: 0,
        z: targetZ + 45,
        rotY: 0,
        moveSpeed: 5,
        isHiding: false,
        animState: 'run',
      },
    });
    await delay(80);
    const serverHider = hub.rooms
      .get(host.room.code)!
      .players.get(hiderClient.playerId)!;
    expect(Math.hypot(serverHider.x - targetX, serverHider.z - targetZ)).toBeLessThan(
      12,
    );
  });

  it('prevents duplicate players on reconnection and restores session cleanly', async () => {
    const host = await createHostedRoom('HostRaju', {
      clientSessionId: 'session-host-1',
    });
    const guest = await joinExistingRoom(host.room.code, 'GuestMeena', {
      clientSessionId: 'session-guest-1',
    });

    // Duplicate join_room with the same clientSessionId reclaims slot without duplicate
    const dupSocket = await connectClient();
    dupSocket.send({
      type: 'join_room',
      roomCode: host.room.code,
      customization: makeCustomization('GuestMeena'),
      clientSessionId: 'session-guest-1',
    });
    const reclaimed = await dupSocket.nextMessage(
      (m) => m.type === 'room_joined',
    );
    expect(reclaimed.playerId).toBe(guest.playerId);
    expect(reclaimed.room?.players).toHaveLength(2);

    // Start match and simulate temporary internet drop for guest
    host.client.send({ type: 'start_match' });
    await host.client.nextMessage(
      (m) => m.type === 'room_state' && m.room?.phase === 'playing',
    );
    await dupSocket.nextMessage(
      (m) => m.type === 'room_state' && m.room?.phase === 'playing',
    );

    await dupSocket.close();

    // Host immediately sees guest marked connected: false while inside grace window
    const disconnectedState = await host.client.nextMessage(
      (m) =>
        m.type === 'room_state' &&
        m.room?.players.some(
          (p) => p.id === guest.playerId && p.connected === false,
        ) === true,
    );
    expect(disconnectedState.room?.players).toHaveLength(2);

    // Invalid reconnect token is rejected cleanly with room_left (slot untouched)
    const intruder = await connectClient();
    intruder.send({
      type: 'rejoin_room',
      roomCode: host.room.code,
      playerId: guest.playerId,
      reconnectToken: 'wrong-token-value',
    });
    const badTokenRes = await intruder.nextMessage((m) => m.type === 'room_left');
    expect(badTokenRes.type).toBe('room_left');

    // Valid reconnect token restores session with zero duplicate players
    const reconnected = await connectClient();
    reconnected.send({
      type: 'rejoin_room',
      roomCode: host.room.code,
      playerId: guest.playerId,
      reconnectToken: reclaimed.reconnectToken,
    });
    const rejoined = await reconnected.nextMessage(
      (m) => m.type === 'room_joined',
    );
    expect(rejoined.playerId).toBe(guest.playerId);
    expect(rejoined.room?.players).toHaveLength(2);
    expect(
      rejoined.room?.players.find((p) => p.id === guest.playerId)?.connected,
    ).toBe(true);
  });

  it('migrates host safely to the next connected player when host disconnects', async () => {
    const host = await createHostedRoom('OriginalHost');
    const p2 = await joinExistingRoom(host.room.code, 'SecondPlayer');
    const p3 = await joinExistingRoom(host.room.code, 'ThirdPlayer');

    // Drop host and wait past 200ms lobby grace period
    await host.client.close();

    const migrated = await p2.client.nextMessage(
      (m) =>
        m.type === 'room_state' &&
        m.room?.hostId === p2.playerId &&
        m.room.players.length === 2,
      1500,
    );
    expect(migrated.room?.hostId).toBe(p2.playerId);
    expect(migrated.room?.players.find((p) => p.id === p2.playerId)?.isHost).toBe(
      true,
    );

    // New host can select map and start match cleanly
    p2.client.send({ type: 'select_map', levelId: 4, unlockedLevel: 15 });
    const mapChanged = await p3.client.nextMessage(
      (m) => m.type === 'room_state' && m.room?.levelId === 4,
    );
    expect(mapChanged.room?.levelId).toBe(4);
  });

  it('handles mid-match join rejection, hider/seeker departures, and fair simultaneous catch verification', async () => {
    const p1 = await createHostedRoom('PlayerA');
    const p2 = await joinExistingRoom(p1.room.code, 'PlayerB');
    const p3 = await joinExistingRoom(p1.room.code, 'PlayerC');

    // Start match with 3 players (1 seeker, 2 hiders)
    p1.client.send({ type: 'start_match' });
    const startState = await p1.client.nextMessage(
      (m) => m.type === 'room_state' && m.room?.phase === 'playing',
    );
    await p2.client.nextMessage(
      (m) => m.type === 'room_state' && m.room?.phase === 'playing',
    );
    await p3.client.nextMessage(
      (m) => m.type === 'room_state' && m.room?.phase === 'playing',
    );

    // Verify strictly 1 Seeker and 2 Hiders
    const seekers = startState.room!.players.filter((p) => p.role === 'seeker');
    const hiders = startState.room!.players.filter((p) => p.role === 'hider');
    expect(seekers).toHaveLength(1);
    expect(hiders).toHaveLength(2);

    // Locked room still rejects mid-match join attempts
    const serverRoom = hub.rooms.get(p1.room.code)!;
    serverRoom.isLocked = true;
    const midJoiner = await connectClient();
    midJoiner.send({
      type: 'join_room',
      roomCode: p1.room.code,
      customization: makeCustomization('MidJoiner'),
    });
    const midErr = await midJoiner.nextMessage((m) => m.type === 'error');
    expect(midErr.message).toMatch(/locked by the host/i);
    serverRoom.isLocked = false;

    const clientsById = new Map([
      [p1.playerId, p1],
      [p2.playerId, p2],
      [p3.playerId, p3],
    ]);
    const seeker = clientsById.get(seekers[0].id)!;
    const hider1 = clientsById.get(hiders[0].id)!;
    const hider2 = clientsById.get(hiders[1].id)!;

    // Position seeker and hider1 directly on top of each other on server to test countdown lock first
    const serverSeeker = serverRoom.players.get(seeker.playerId)!;
    const serverHider1 = serverRoom.players.get(hider1.playerId)!;
    const serverHider2 = serverRoom.players.get(hider2.playerId)!;
    serverSeeker.x = 0;
    serverSeeker.y = 0;
    serverSeeker.z = 0;
    serverHider1.x = 0.5;
    serverHider1.y = 0;
    serverHider1.z = 0.5;
    serverHider2.x = 0.8;
    serverHider2.y = 4.2; // Different floor (dy > 2.35m)
    serverHider2.z = 0.5;

    // Tagging during headstart countdown must be rejected silently
    seeker.client.send({ type: 'try_tag', targetPlayerId: hider1.playerId });
    await delay(60);
    expect(serverHider1.caught).toBe(false);

    // Wait for 0.25s headstart countdown to finish
    await seeker.client.nextMessage(
      (m) => m.type === 'match_event' && m.eventKind === 'seek_start',
      1500,
    );

    // Non-seeker try_tag must be ignored
    hider1.client.send({ type: 'try_tag', targetPlayerId: hider2.playerId });
    await delay(50);
    expect(serverHider2.caught).toBe(false);

    // Tagging across floors (dy = 4.2m > 1.65m) must fail
    seeker.client.send({ type: 'try_tag', targetPlayerId: hider2.playerId });
    await delay(50);
    expect(serverHider2.caught).toBe(false);

    // Hider on terrace (y = 3.14m) trying to slap a hider directly below on ground (y = 0m) must fail
    serverHider2.x = serverHider1.x + 0.4;
    serverHider2.z = serverHider1.z;
    serverHider2.y = 3.14;
    hider2.client.send({ type: 'try_slap_hider', targetPlayerId: hider1.playerId });
    await delay(60);
    const terraceSlaps = hider1.client.messages.filter(
      (m) => m.type === 'match_event' && m.eventKind === 'hider_slap',
    );
    expect(terraceSlaps).toHaveLength(0);

    // Hider2 leaves mid-match -> 1 hider remains, match continues
    hider2.client.send({ type: 'leave_room' });
    const afterLeave = await seeker.client.nextMessage(
      (m) =>
        m.type === 'room_state' &&
        m.room?.phase === 'playing' &&
        m.room.players.length === 2,
    );
    expect(afterLeave.room?.players.map((p) => p.id)).not.toContain(
      hider2.playerId,
    );

    // Simultaneous duplicate try_tag packets on the final hider -> exactly 1 catch & 1 match_end
    seeker.client.send({ type: 'try_tag', targetPlayerId: hider1.playerId });
    seeker.client.send({ type: 'try_tag', targetPlayerId: hider1.playerId });
    seeker.client.send({ type: 'try_tag', targetPlayerId: hider1.playerId });

    const endState = await seeker.client.nextMessage(
      (m) => m.type === 'room_state' && m.room?.phase === 'ended',
      1500,
    );
    await delay(100);

    expect(endState.room?.winner).toBe('seekers');
    const tagCaughtEvents = seeker.client.messages.filter(
      (m) =>
        m.type === 'match_event' &&
        m.eventKind === 'tag_caught' &&
        m.taggedPlayerId === hider1.playerId,
    );
    const matchEndEvents = seeker.client.messages.filter(
      (m) => m.type === 'match_event' && m.eventKind === 'match_end',
    );
    expect(tagCaughtEvents).toHaveLength(1);
    expect(matchEndEvents).toHaveLength(1);
  });

  it('allows friends to join an active game via invite code as Hider during countdown and as Spectator mid-match', async () => {
    const p1 = await createHostedRoom('HostInvite');
    const p2 = await joinExistingRoom(p1.room.code, 'GuestOne');

    p1.client.send({ type: 'start_match' });
    await p1.client.nextMessage(
      (m) => m.type === 'room_state' && m.room?.phase === 'playing',
    );
    await p2.client.nextMessage(
      (m) => m.type === 'room_state' && m.room?.phase === 'playing',
    );

    // Friend 1 joins via room code while hide countdown is still active -> spawns as active Hider
    const serverRoom = hub.rooms.get(p1.room.code)!;
    serverRoom.countdownTimer = 5;
    const countdownFriend = await joinExistingRoom(p1.room.code, 'CountdownFriend');
    const countdownPlayer = countdownFriend.room.players.find(
      (p) => p.id === countdownFriend.playerId,
    )!;
    expect(countdownFriend.room.phase).toBe('playing');
    expect(countdownPlayer.role).toBe('hider');
    expect(countdownPlayer.caught).toBe(false);
    expect(countdownPlayer.liveStatus).toBe('moving');

    // End countdown so seek phase is active
    serverRoom.countdownTimer = 0;

    // Friend 2 joins via room code after seek phase started -> joins live game as Spectator
    const spectatorFriend = await joinExistingRoom(p1.room.code, 'SpectatorFriend');
    const spectatorPlayer = spectatorFriend.room.players.find(
      (p) => p.id === spectatorFriend.playerId,
    )!;
    expect(spectatorFriend.room.phase).toBe('playing');
    expect(spectatorPlayer.role).toBe('hider');
    expect(spectatorPlayer.caught).toBe(true);
    expect(spectatorPlayer.liveStatus).toBe('caught');
    expect(serverRoom.players.get(spectatorFriend.playerId)?.joinedAsSpectator).toBe(
      true,
    );

    // Return to lobby and start next round -> former spectator is now an active participant
    p1.client.send({ type: 'return_to_lobby' });
    await p1.client.nextMessage(
      (m) => m.type === 'room_state' && m.room?.phase === 'lobby',
    );
    p1.client.send({ type: 'start_match' });
    const round2 = await spectatorFriend.client.nextMessage(
      (m) =>
        m.type === 'room_state' &&
        m.room?.phase === 'playing' &&
        m.room.roundNumber >= 2,
    );
    const round2Spectator = round2.room!.players.find(
      (p) => p.id === spectatorFriend.playerId,
    )!;
    expect(round2Spectator.caught).toBe(false);
    expect(serverRoom.players.get(spectatorFriend.playerId)?.joinedAsSpectator).toBe(
      false,
    );
  });

  it('awards Hiders win when seeker leaves mid-match with multiple hiders still playing', async () => {
    const p1 = await createHostedRoom('Alpha');
    const p2 = await joinExistingRoom(p1.room.code, 'Beta');
    const p3 = await joinExistingRoom(p1.room.code, 'Gamma');

    p1.client.send({ type: 'start_match' });
    const startState = await p1.client.nextMessage(
      (m) => m.type === 'room_state' && m.room?.phase === 'playing',
    );
    await p2.client.nextMessage(
      (m) => m.type === 'room_state' && m.room?.phase === 'playing',
    );
    await p3.client.nextMessage(
      (m) => m.type === 'room_state' && m.room?.phase === 'playing',
    );

    const clientsById = new Map([
      [p1.playerId, p1],
      [p2.playerId, p2],
      [p3.playerId, p3],
    ]);
    const seekerId = startState.room!.players.find((p) => p.role === 'seeker')!.id;
    const hiderId = startState.room!.players.find((p) => p.role === 'hider')!.id;

    clientsById.get(seekerId)!.client.send({ type: 'leave_room' });

    const ended = await clientsById.get(hiderId)!.client.nextMessage(
      (m) => m.type === 'room_state' && m.room?.phase === 'ended',
      1500,
    );
    expect(ended.room?.winner).toBe('hiders');
  });

  it('prunes disconnected lobby players when host starts a match so no ghost players spawn', async () => {
    const host = await createHostedRoom('HostOne');
    const p2 = await joinExistingRoom(host.room.code, 'ConnectedFriend');
    const p3 = await joinExistingRoom(host.room.code, 'DroppedFriend');

    // p3 drops in lobby (still inside 200ms lobby grace window)
    await p3.client.close();
    await host.client.nextMessage(
      (m) =>
        m.type === 'room_state' &&
        m.room?.players.some((p) => p.id === p3.playerId && p.connected === false) === true,
    );

    // Host starts match immediately while p3 is disconnected
    host.client.send({ type: 'start_match' });
    const started = await host.client.nextMessage(
      (m) => m.type === 'room_state' && m.room?.phase === 'playing',
    );
    await p2.client.nextMessage(
      (m) => m.type === 'room_state' && m.room?.phase === 'playing',
    );

    expect(started.room?.players).toHaveLength(2);
    expect(started.room?.players.map((p) => p.id)).not.toContain(p3.playerId);
    expect(started.room?.players.filter((p) => p.role === 'seeker')).toHaveLength(1);
    expect(started.room?.players.filter((p) => p.role === 'hider')).toHaveLength(1);
  });

  it('validates 10-player simultaneous movement, ground/height bounds, and same-floor overlap separation on server', async () => {
    const host = await createHostedRoom('PhysHost');
    const allPlayers = [host];
    for (let i = 2; i <= 10; i++) {
      allPlayers.push(await joinExistingRoom(host.room.code, `PhysPlayer${i}`));
    }
    expect(allPlayers).toHaveLength(10);

    host.client.send({ type: 'start_match' });
    await Promise.all(
      allPlayers.map((p) =>
        p.client.nextMessage(
          (m) => m.type === 'room_state' && m.room?.phase === 'playing',
        ),
      ),
    );
    await host.client.nextMessage(
      (m) => m.type === 'match_event' && m.eventKind === 'seek_start',
      1500,
    );

    const serverRoom = hub.rooms.get(host.room.code)!;

    // 1. Place two players close together on ground and attempt to walk onto exact same coordinates
    const pA = allPlayers[0];
    const pB = allPlayers[1];
    const sA = serverRoom.players.get(pA.playerId)!;
    const sB = serverRoom.players.get(pB.playerId)!;
    sA.x = 4.0;
    sA.y = 0;
    sA.z = 4.0;
    sB.x = 4.9;
    sB.y = 0;
    sB.z = 4.0;

    pB.client.send({
      type: 'player_state',
      state: {
        x: 4.0,
        y: -3.5, // Invalid negative ground depth must be clamped to 0
        z: 4.0,
        rotY: 0,
        moveSpeed: 4.5,
        isHiding: false,
        animState: 'run',
      },
    });

    // 2. Simultaneously send movement from all 10 players, including a vertical fly attempt on player 3
    const pC = allPlayers[2];
    const sC = serverRoom.players.get(pC.playerId)!;
    sC.x = 0;
    sC.y = 0;
    sC.z = 0;
    pC.client.send({
      type: 'player_state',
      state: {
        x: 0.4,
        y: 9.0, // Instant fly spike must be vertical-rate clamped
        z: 0.4,
        rotY: 0.2,
        moveSpeed: 4,
        isHiding: false,
        animState: 'jump',
      },
    });

    // 3. Player on upper terrace (y = 3.2m) directly above sA (4, 0, 4) must NOT be pushed sideways
    const pTerrace = allPlayers[3];
    const sTerrace = serverRoom.players.get(pTerrace.playerId)!;
    sTerrace.x = 4.2;
    sTerrace.y = 3.2;
    sTerrace.z = 4.0;
    pTerrace.client.send({
      type: 'player_state',
      state: {
        x: 4.0,
        y: 3.2,
        z: 4.0,
        rotY: 0,
        moveSpeed: 2,
        isHiding: false,
        animState: 'walk',
      },
    });

    // Remaining players move normally across the village
    for (let i = 4; i < allPlayers.length; i++) {
      const sp = serverRoom.players.get(allPlayers[i].playerId)!;
      allPlayers[i].client.send({
        type: 'player_state',
        state: {
          x: sp.x + 0.35,
          y: 0,
          z: sp.z - 0.25,
          rotY: 0.5,
          moveSpeed: 4.0,
          isHiding: false,
          animState: 'run',
        },
      });
    }

    await delay(100);

    // Verify ground clamp (never sinks below y = 0) and same-floor separation >= 0.66m
    expect(sB.y).toBe(0);
    expect(Math.hypot(sB.x - sA.x, sB.z - sA.z)).toBeGreaterThanOrEqual(0.66);

    // Verify vertical fly spike was rate-clamped below 9.0m
    expect(sC.y).toBeLessThan(6.5);

    // Verify terrace player stayed cleanly at (4.0, 3.2, 4.0) directly above ground player sA
    expect(sTerrace.x).toBeCloseTo(4.0, 2);
    expect(sTerrace.y).toBeCloseTo(3.2, 2);
    expect(sTerrace.z).toBeCloseTo(4.0, 2);

    // Verify every single one of the 10 players has finite valid coordinates within arena bounds
    for (const p of allPlayers) {
      const sp = serverRoom.players.get(p.playerId)!;
      expect(Number.isFinite(sp.x)).toBe(true);
      expect(Number.isFinite(sp.y)).toBe(true);
      expect(Number.isFinite(sp.z)).toBe(true);
      expect(sp.y).toBeGreaterThanOrEqual(0);
    }
  });

  it('synchronizes interactive seatId (benches, swings, spinning chairs) across players and clears on dismount', async () => {
    const host = await createHostedRoom('SeatHost');
    const guest = await joinExistingRoom(host.room.code, 'SeatGuest');

    host.client.send({ type: 'start_match' });
    await Promise.all([
      host.client.nextMessage((m) => m.type === 'room_state' && m.room?.phase === 'playing'),
      guest.client.nextMessage((m) => m.type === 'room_state' && m.room?.phase === 'playing'),
    ]);
    await host.client.nextMessage(
      (m) => m.type === 'match_event' && m.eventKind === 'seek_start',
      1500,
    );

    // Guest sits on a spinning office chair
    guest.client.send({
      type: 'player_state',
      state: {
        x: 2,
        y: 0,
        z: 3,
        rotY: 1.2,
        moveSpeed: 0,
        isHiding: false,
        animState: 'sitting',
        seatId: 'air_sky_spin_w',
      },
    });

    const satBroadcast = await host.client.nextMessage(
      (m) =>
        m.type === 'player_positions' &&
        Array.isArray(m.positions) &&
        m.positions.some((p) => p.id === guest.playerId && p.seatId === 'air_sky_spin_w'),
      1500,
    );
    const satSnap = satBroadcast.positions!.find((p) => p.id === guest.playerId)!;
    expect(satSnap.animState).toBe('sitting');
    expect(satSnap.seatId).toBe('air_sky_spin_w');

    // Guest dismounts cleanly -> seatId clears to null
    guest.client.send({
      type: 'player_state',
      state: {
        x: 2.5,
        y: 0,
        z: 3.5,
        rotY: 1.2,
        moveSpeed: 2.1,
        isHiding: false,
        animState: 'walk',
        seatId: null,
      },
    });

    const stoodBroadcast = await host.client.nextMessage(
      (m) =>
        m.type === 'player_positions' &&
        Array.isArray(m.positions) &&
        m.positions.some((p) => p.id === guest.playerId && p.seatId === null),
      1500,
    );
    const stoodSnap = stoodBroadcast.positions!.find((p) => p.id === guest.playerId)!;
    expect(stoodSnap.seatId).toBeNull();
  });

  it('blocks the same verified account from joining a room twice while active and lets it retake seat after disconnect', async () => {
    const authToken = mintFirestoreSessionToken({
      uid: 'fs_fedcba9876543210fedcba98',
      username: 'DuplicateCheck',
      usernameLower: 'duplicatecheck',
      profileKey: 'c'.repeat(64),
      authProofId: 'd'.repeat(64),
    });

    const host = await createHostedRoom('HostDup');
    const roomCode = host.room.code;

    const firstTab = await connectClient();
    firstTab.send({
      type: 'join_room',
      roomCode,
      customization: makeCustomization('DuplicateCheck'),
      authToken,
    });
    const firstJoined = await firstTab.nextMessage((m) => m.type === 'room_joined');
    expect(firstJoined.room?.players).toHaveLength(2);

    // Second concurrent tab with the exact same verified account must be rejected
    const secondTab = await connectClient();
    secondTab.send({
      type: 'join_room',
      roomCode,
      customization: makeCustomization('DuplicateCheck'),
      authToken,
    });
    const dupErr = await secondTab.nextMessage((m) => m.type === 'error');
    expect(dupErr.message).toMatch(/already connected/i);
    expect(hub.rooms.get(roomCode)?.players.size).toBe(2);

    // Disconnect first tab, then join from second tab within grace window: must cleanly retake seat without creating a duplicate player
    await firstTab.close();
    await delay(40);

    secondTab.send({
      type: 'join_room',
      roomCode,
      customization: makeCustomization('DuplicateCheck'),
      authToken,
    });
    const resumed = await secondTab.nextMessage((m) => m.type === 'room_joined');
    expect(resumed.playerId).toBe(firstJoined.playerId);
    expect(resumed.room?.players).toHaveLength(2);
  });

  it('allows instant join_room without blocking on auth token and attaches verified auth via identify_auth', async () => {
    const host = await createHostedRoom('InstantHost');
    const guest = await joinExistingRoom(host.room.code, 'FastGuest');

    const serverGuest = hub.rooms
      .get(host.room.code)!
      .players.get(guest.playerId)!;
    expect(serverGuest.authUid).toBeNull();

    const lateAuthToken = mintFirestoreSessionToken({
      uid: 'fs_0123456789abcdef01234567',
      username: 'FastGuest',
      usernameLower: 'fastguest',
      profileKey: 'a'.repeat(64),
      authProofId: 'b'.repeat(64),
    });

    guest.client.send({
      type: 'identify_auth',
      authToken: lateAuthToken,
      avatarId: 'meena',
    });
    await delay(25);

    expect(serverGuest.authUid).toBe('fs_0123456789abcdef01234567');
    expect(serverGuest.avatarId).toBe('meena');
    expect(hub.rooms.get(host.room.code)?.players.size).toBe(2);
  });
});

describe('RemotePlayerInterpolator smooth movement & anti-teleport', () => {
  it('smoothly interpolates positions and shortest-angle yaw across jittery snapshots', () => {
    const interp = new RemotePlayerInterpolator({
      x: 0,
      y: 0,
      z: 0,
      rotY: Math.PI - 0.1,
      moveSpeed: 0,
      isHiding: false,
      animState: 'idle',
    });

    // Feed jittery snapshots moving along +X and rotating across +PI -> -PI wrap boundary
    interp.pushSnapshot(
      {
        x: 0,
        y: 0,
        z: 0,
        rotY: Math.PI - 0.1,
        moveSpeed: 4,
        isHiding: false,
        animState: 'run',
      },
      1000,
      1000,
    );
    interp.pushSnapshot(
      {
        x: 2,
        y: 0.2,
        z: 0,
        rotY: -Math.PI + 0.1,
        moveSpeed: 4,
        isHiding: false,
        animState: 'run',
      },
      1100,
      1120,
    );
    interp.pushSnapshot(
      {
        x: 4,
        y: 0.4,
        z: 0,
        rotY: -Math.PI + 0.2,
        moveSpeed: 4,
        isHiding: false,
        animState: 'run',
      },
      1200,
      1205,
    );

    const mid = interp.sample(1185, 1 / 60);
    expect(mid).not.toBeNull();
    expect(mid!.teleported).toBe(false);
    expect(mid!.x).toBeGreaterThan(0);
    expect(mid!.x).toBeLessThan(4);
    // Shortest angle between +3.04 and -3.04 passes through PI, never 0
    const shortest = lerpShortestAngle(Math.PI - 0.1, -Math.PI + 0.1, 0.5);
    expect(Math.abs(Math.abs(shortest) - Math.PI)).toBeLessThan(0.05);
  });

  it('caps dead-reckoning distance when packets stall and snaps cleanly on large respawns', () => {
    const interp = new RemotePlayerInterpolator({
      x: 0,
      y: 0,
      z: 0,
      rotY: 0,
      moveSpeed: 5,
      isHiding: false,
      animState: 'run',
    });

    interp.pushSnapshot(
      {
        x: 0,
        y: 0,
        z: 0,
        rotY: 0,
        moveSpeed: 5,
        isHiding: false,
        animState: 'run',
      },
      1000,
      1000,
    );
    interp.pushSnapshot(
      {
        x: 1,
        y: 0,
        z: 0,
        rotY: 0,
        moveSpeed: 5,
        isHiding: false,
        animState: 'run',
      },
      1100,
      1100,
    );

    // Simulate a 2-second packet stall: position must not run away infinitely
    const stalled = interp.sample(3100, 1 / 60);
    expect(stalled).not.toBeNull();
    expect(stalled!.x).toBeLessThan(3.0);

    // Large respawn jump (> 9.5m) snaps cleanly instead of streaking across the map
    interp.pushSnapshot(
      {
        x: 25,
        y: 0,
        z: -20,
        rotY: 1,
        moveSpeed: 0,
        isHiding: false,
        animState: 'idle',
      },
      3200,
      3200,
    );
    const snapped = interp.sample(3320, 1 / 60);
    expect(snapped).not.toBeNull();
    expect(snapped!.teleported).toBe(true);
    expect(snapped!.x).toBeCloseTo(25, 2);
    expect(snapped!.z).toBeCloseTo(-20, 2);
  });

  it('prevents micro-jitter when stationary and never outputs negative ground elevation', () => {
    const interp = new RemotePlayerInterpolator({
      x: 3.5,
      y: 0,
      z: -2.2,
      rotY: 0.5,
      moveSpeed: 0,
      isHiding: false,
      animState: 'idle',
    });

    interp.pushSnapshot(
      {
        x: 3.5,
        y: 0.1,
        z: -2.2,
        rotY: 0.5,
        moveSpeed: 0,
        isHiding: false,
        animState: 'idle',
      },
      1000,
      1000,
    );
    interp.pushSnapshot(
      {
        x: 3.501,
        y: 0,
        z: -2.201,
        rotY: 0.5,
        moveSpeed: 0,
        isHiding: false,
        animState: 'idle',
      },
      1060,
      1060,
    );

    // Extrapolation downward must never sink below y = 0
    const settled1 = interp.sample(1300, 1 / 60);
    expect(settled1).not.toBeNull();
    expect(settled1!.y).toBeGreaterThanOrEqual(0);

    // Stationary position settles completely without micro-jitter
    const settled2 = interp.sample(1350, 1 / 60);
    expect(settled2).not.toBeNull();
    expect(Math.hypot(settled2!.x - settled1!.x, settled2!.z - settled1!.z)).toBeLessThan(0.002);
  });
});
