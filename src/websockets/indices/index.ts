import { getWsClient } from "../transport/index.js";
import * as websocket from "websocket";

// Indices Aggregate:
export interface IAggregateIndexEvent {
  ev: string; // Event Type ( A = Second Agg, AM = Minute Agg )
  sym: string; // Symbol Ticker
  o: number; // Tick Open Price
  op: number; // Today's Open Price
  c: number; // Tick Close Price
  h: number; // Tick High Price
  l: number; // Tick Low Price
  s: number; // Tick Start Timestamp ( Unix MS )
  e: number; // Tick End Timestamp ( Unix MS )
}

// Indices Value:
export interface IIndexValueEvent {
  ev: string; // Event Type
  val: string; // Value of the Index
  T: string; // Assigned Ticker of the Index
  t: number; // Timestamp ( Unix MS )
}

// Indices business feeds. Business customers open one connection per licensed
// feed, on wss://business.massive.com (real-time) or
// wss://delayed-business.massive.com (15-minute delayed). Individual plans use
// the combined feed, so they pass no feed.
export const IndicesFeed = {
  CboeMain: "cboe-main",
  CboeCGI: "cboe-cgi",
  CboeFTSE: "cboe-ftse",
  CboeMSCI: "cboe-msci",
  CboeCCCY: "cboe-cccy",
  CboeINAV: "cboe-inav",
  CboeMorningstar: "cboe-mstar",
  NasdaqGIDS: "nasdaq-gids",
  CMEDowJones: "cme-dow-jones",
} as const;

export type IndicesFeed = typeof IndicesFeed[keyof typeof IndicesFeed];

export const getIndicesWebsocket = (
  apiKey: string,
  apiBase = "wss://socket.massive.com",
  feed?: IndicesFeed
): websocket.w3cwebsocket =>
  getWsClient(`${apiBase}/indices${feed ? `/${feed}` : ""}`, apiKey);
