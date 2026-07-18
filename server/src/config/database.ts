import dns from "node:dns";
import mongoose from "mongoose";
import { dnsServers, env } from "./env.js";

export async function connectDatabase() {
  mongoose.set("strictQuery", true);

  if (dnsServers?.length) {
    dns.setServers(dnsServers);
  }

  console.info("MongoDB connection target", {
    uri: redactMongoUri(env.MONGO_URI),
    dnsServers: dnsServers?.length ? dnsServers : "system default",
  });

  try {
    await mongoose.connect(env.MONGO_URI, {
      serverSelectionTimeoutMS: 15000,
    });
    console.info("MongoDB connected");
  } catch (error) {
    logMongoConnectionError(error);
    throw error;
  }
}

function redactMongoUri(uri: string) {
  return uri.replace(/(mongodb(?:\+srv)?:\/\/[^:]+:)[^@]+(@)/, "$1***REDACTED***$2");
}

function logMongoConnectionError(error: unknown) {
  if (!(error instanceof Error)) {
    console.error("MongoDB connection failed with non-error value", error);
    return;
  }

  const details = error as Error & {
    code?: string;
    syscall?: string;
    hostname?: string;
    cause?: unknown;
  };

  console.error("MongoDB connection failed", {
    name: details.name,
    message: details.message,
    code: details.code,
    syscall: details.syscall,
    hostname: details.hostname,
    cause: details.cause,
    stack: details.stack,
  });
}
