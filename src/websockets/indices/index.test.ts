import { strict as assert } from "assert";
import http from "http";
import type { AddressInfo } from "net";
import websocket from "websocket";

import { websocketClient, IndicesFeed } from "../index.js";

// A local server that records the path each client connects to and the first
// message it sends, so nothing here calls the live API.
const startServer = async () => {
  const httpServer = http.createServer();
  const wsServer = new websocket.server({ httpServer });
  const connections: { path: string; firstMessage: Promise<string> }[] = [];

  wsServer.on("request", (request) => {
    const connection = request.accept(undefined, request.origin);
    connections.push({
      path: request.resource,
      firstMessage: new Promise((resolve) =>
        connection.once("message", (msg) =>
          resolve(msg.type === "utf8" ? msg.utf8Data : "")
        )
      ),
    });
  });

  await new Promise<void>((resolve) =>
    httpServer.listen(0, "127.0.0.1", resolve)
  );
  const { port } = httpServer.address() as AddressInfo;

  return {
    apiBase: `ws://127.0.0.1:${port}`,
    connections,
    close: () => {
      wsServer.shutDown();
      httpServer.close();
    },
  };
};

const connect = async (ws: websocket.w3cwebsocket) => {
  // getWsClient sends the auth message from onopen; wait for it to run.
  const authOnOpen = ws.onopen;
  await new Promise<void>((resolve, reject) => {
    ws.onopen = () => {
      authOnOpen?.();
      resolve();
    };
    ws.onerror = reject;
  });
};

describe("indices websocket", () => {
  let server: Awaited<ReturnType<typeof startServer>>;

  beforeEach(async () => {
    server = await startServer();
  });

  afterEach(() => server.close());

  it("connects to the combined /indices path without a feed", async () => {
    const ws = websocketClient("KEY", server.apiBase).indices();
    await connect(ws);

    assert.equal(server.connections[0].path, "/indices");
    assert.deepEqual(JSON.parse(await server.connections[0].firstMessage), {
      action: "auth",
      params: "KEY",
    });
    ws.close();
  });

  it("connects to each feed path and authenticates", async () => {
    const client = websocketClient("KEY", server.apiBase);
    const feeds = Object.values(IndicesFeed);

    for (const feed of feeds) {
      const ws = client.indices(feed);
      await connect(ws);
      ws.close();
    }

    assert.deepEqual(
      server.connections.map((c) => c.path),
      [
        "/indices/cboe-main",
        "/indices/cboe-cgi",
        "/indices/cboe-ftse",
        "/indices/cboe-msci",
        "/indices/cboe-cccy",
        "/indices/cboe-inav",
        "/indices/cboe-mstar",
        "/indices/nasdaq-gids",
        "/indices/cme-dow-jones",
      ]
    );
    for (const c of server.connections) {
      assert.equal(JSON.parse(await c.firstMessage).action, "auth");
    }
  });
});
