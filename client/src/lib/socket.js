import { io } from "socket.io-client";
import { API_URL, DEMO_MODE } from "./api";

// Stub socket used when running in demo/static mode (no backend)
const stubSocket = {
  connect: () => {},
  disconnect: () => {},
  emit: () => {},
  on: () => {},
  off: () => {},
  id: "demo",
};

export const socket = DEMO_MODE
  ? stubSocket
  : io(API_URL, { autoConnect: false, transports: ["websocket"] });
