import { websocketClient, IndicesFeed } from "@massive.com/client-js";

/*
	This example connects to the indices for business websocket. Business customers
	open one connection per licensed feed: use wss://business.massive.com for
	real-time or wss://delayed-business.massive.com for 15-minute delayed.

	Feeds: IndicesFeed.CboeMain, CboeCGI, CboeFTSE, CboeMSCI, CboeCCCY, CboeINAV,
	CboeMorningstar, NasdaqGIDS, CMEDowJones.
*/

const client = websocketClient(process.env.MASSIVE_API_KEY, "wss://business.massive.com");

// one connection per feed, e.g. Dow Jones on wss://business.massive.com/indices/cme-dow-jones
const ws = client.indices(IndicesFeed.CMEDowJones);

ws.onerror = (err) => console.log("Failed to connect", err);
ws.onclose = (code, reason) => console.log("Connection closed", code, reason);

ws.onmessage = (msg) => {
	const parsedMessage = JSON.parse(msg.data);

	// wait until authentication succeeds, then subscribe. Channels are unchanged:
	// V (value), AM (minute aggregates) and A (second aggregates, real-time only)
	if (parsedMessage[0].ev === "status" && parsedMessage[0].status === "auth_success") {
		console.log("Subscribing to the value channel for I:DJI");
		ws.send(JSON.stringify({ action: "subscribe", params: "V.I:DJI" }));
	}

	console.log("Message received:", parsedMessage);
};
