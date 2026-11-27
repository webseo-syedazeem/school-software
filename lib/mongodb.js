import mongoose from 'mongoose';
import {
  INITIAL_STUDENTS,
  INITIAL_ADMISSIONS,
  INITIAL_INVOICES,
  INITIAL_NURSE_LOGS,
  INITIAL_BOOKS,
  INITIAL_GRADEBOOK,
  INITIAL_ACTIVITIES
} from './initialData.js';

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

export async function connectToDatabase() {
  const uri = process.env.MONGODB_URI;

  if (!uri || uri.trim() === '') {
    return { isConnected: false, fallbackStore: getFallbackStore() };
  }

  if (cached.conn) {
    return { isConnected: true, conn: cached.conn };
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    };

    cached.promise = mongoose.connect(uri, opts).then((mongooseInstance) => {
      console.log('>>> Connected to MongoDB successfully.');
      return mongooseInstance;
    }).catch(err => {
      console.warn('>>> MongoDB connection failed, falling back to local store:', err.message);
      cached.promise = null;
      return null;
    });
  }

  try {
    cached.conn = await cached.promise;
    if (cached.conn) {
      return { isConnected: true, conn: cached.conn };
    }
  } catch (e) {
    cached.promise = null;
  }

  return { isConnected: false, fallbackStore: getFallbackStore() };
}

// In-Memory Live Fallback Store (maintains state across API calls in the Node process)
if (!global.__edunova_store) {
  global.__edunova_store = {
    students: JSON.parse(JSON.stringify(INITIAL_STUDENTS)),
    admissions: JSON.parse(JSON.stringify(INITIAL_ADMISSIONS)),
    invoices: JSON.parse(JSON.stringify(INITIAL_INVOICES)),
    nurseLogs: JSON.parse(JSON.stringify(INITIAL_NURSE_LOGS)),
    books: JSON.parse(JSON.stringify(INITIAL_BOOKS)),
    gradebook: JSON.parse(JSON.stringify(INITIAL_GRADEBOOK)),
    activities: JSON.parse(JSON.stringify(INITIAL_ACTIVITIES)),
    visitors: [
      { id: 1, name: 'Jordan Ellis', purpose: 'Parent meeting', time: '10:30 AM', badgeCode: 'V-8821', status: 'checked_in' }
    ],
    emergencies: [],
    attendance: {
      'Geometry-Period3-Room118': {
        markedAt: new Date().toISOString(),
        records: [
          { name: 'Amelia Hart', status: 'P' },
          { name: 'Ethan Brooks', status: 'P' },
          { name: 'Priya Nair', status: 'P' },
          { name: 'Noah Williams', status: 'A' },
          { name: 'Jamal Carter', status: 'L' },
          { name: 'Olivia Bennett', status: 'P' },
          { name: 'Diego Alvarez', status: 'P' },
          { name: 'Lily Chen', status: 'P' }
        ]
      }
    },
    timetable: null
  };
}

export function getFallbackStore() {
  return global.__edunova_store;
}
