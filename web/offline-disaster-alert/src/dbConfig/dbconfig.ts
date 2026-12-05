import mongoose from "mongoose";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = globalThis.mongooseCache ?? {
  conn: null,
  promise: null,
};

globalThis.mongooseCache = cached;

export async function connect(): Promise<typeof mongoose> {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (mongoose.connection.readyState !== 1 && mongoose.connection.readyState !== 2) {
    cached.conn = null;
    cached.promise = null;
  }

  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error("MONGO_URI environment variable is not defined");
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(mongoUri, {
        bufferCommands: false,
      })
      .then(async (mongooseInstance) => {
        console.log(
          `MongoDB connected successfully to database: ${mongooseInstance.connection.name}`
        );
        try {
          const usersCol = mongooseInstance.connection.db?.collection("users");
          if (usersCol) {
            const indexes = await usersCol.indexes();
            for (const idx of indexes) {
              if (idx.name === "email_1" || idx.name === "username_1") {
                await usersCol.dropIndex(idx.name);
                console.log(`Dropped stale index ${idx.name} on users`);
              }
            }
          }
        } catch (indexErr) {
          console.warn("Index check skipped:", indexErr);
        }
        return mongooseInstance;
      })
      .catch((err) => {
        cached.promise = null;
        console.error("MongoDB connection error:", err);
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
