// Storage health and live record counts for every collection.
import { COLLECTIONS } from '../../lib/collections';
import { repo, isConnected, dbError } from '../../lib/db';
import { withAuth } from '../../lib/auth';

export default withAuth(async (req, res) => {
  const connected = await isConnected();
  const counts = {};
  await Promise.all(Object.keys(COLLECTIONS).map(async c => { counts[c] = await (await repo(c)).count(); }));
  res.setHeader('Cache-Control', 'no-store');
  return res.json({
    success: true, connected, mode: connected ? 'mongodb' : 'memory', counts,
    error: connected ? null : dbError(),
    message: connected ? 'Connected to MongoDB. All records are stored permanently.'
      : 'MongoDB is not reachable. Records are kept in temporary server memory and will be lost when the server restarts.'
  });
});
