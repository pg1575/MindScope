import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

let server: MongoMemoryServer | null = null;

/** Starts a throwaway in-memory MongoDB for this test file. */
export async function startDb(): Promise<void> {
  server = await MongoMemoryServer.create();
  await mongoose.connect(server.getUri(), { dbName: "mindscope-test" });
  await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));
}

export async function clearDb(): Promise<void> {
  const collections = await mongoose.connection.db!.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

export async function stopDb(): Promise<void> {
  await mongoose.disconnect();
  await server?.stop();
  server = null;
}
