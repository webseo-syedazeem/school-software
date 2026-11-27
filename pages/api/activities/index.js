import { getFallbackStore } from '../../../lib/mongodb';

export default async function handler(req, res) {
  const store = getFallbackStore();
  return res.status(200).json({
    success: true,
    data: store.activities.slice(0, 20)
  });
}
