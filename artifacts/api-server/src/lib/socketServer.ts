import { Server } from "socket.io";
import type { Server as HttpServer } from "http";
import { logger } from "./logger";

interface Device {
  id: string;
  name: string;
  socketId: string;
  connectedAt: number;
}

const devices = new Map<string, Device>();

function broadcastDevices(io: Server) {
  const deviceList = Array.from(devices.values());
  io.emit("devices_updated", { devices: deviceList });
}

export function setupSocketServer(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    path: "/api/socket.io",
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    logger.info({ socketId: socket.id }, "Socket connected");

    socket.on("register", ({ name, deviceId }: { name: string; deviceId: string }) => {
      const device: Device = {
        id: deviceId,
        name,
        socketId: socket.id,
        connectedAt: Date.now(),
      };
      devices.set(socket.id, device);
      logger.info({ socketId: socket.id, name }, "Device registered");
      broadcastDevices(io);
    });

    socket.on("call_offer", ({ targetSocketId }: { targetSocketId: string }) => {
      const caller = devices.get(socket.id);
      if (!caller) return;
      logger.info({ from: socket.id, to: targetSocketId }, "Call offer");
      io.to(targetSocketId).emit("incoming_call", {
        callerSocketId: socket.id,
        callerName: caller.name,
      });
    });

    socket.on("call_accept", ({ callerSocketId }: { callerSocketId: string }) => {
      const answerer = devices.get(socket.id);
      logger.info({ from: socket.id, to: callerSocketId }, "Call accepted");
      io.to(callerSocketId).emit("call_accepted", {
        answererSocketId: socket.id,
        answererName: answerer?.name ?? "Unknown",
      });
    });

    socket.on("call_reject", ({ callerSocketId }: { callerSocketId: string }) => {
      logger.info({ from: socket.id, to: callerSocketId }, "Call rejected");
      io.to(callerSocketId).emit("call_rejected");
    });

    socket.on("call_end", ({ targetSocketId }: { targetSocketId: string }) => {
      logger.info({ from: socket.id, to: targetSocketId }, "Call ended");
      io.to(targetSocketId).emit("call_ended");
    });

    socket.on("disconnect", () => {
      const device = devices.get(socket.id);
      logger.info({ socketId: socket.id, name: device?.name }, "Socket disconnected");
      devices.delete(socket.id);
      broadcastDevices(io);
    });
  });

  return io;
}
