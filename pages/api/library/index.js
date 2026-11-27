import { connectToDatabase, getFallbackStore } from '../../../lib/mongodb';
import { parseBody } from '../../../lib/parseBody';
import Book from '../../../models/Book';

export default async function handler(req, res) {
  const { method } = req;
  const { isConnected } = await connectToDatabase();
  const store = getFallbackStore();
  const body = parseBody(req);

  if (method === 'GET') {
    const { q = '' } = req.query;
    const qLower = q.toLowerCase();

    let list = store.books;
    if (isConnected) {
      try {
        const books = await Book.find().lean();
        if (books.length > 0) list = books;
      } catch (e) {
        console.error('Mongo library error:', e.message);
      }
    }

    if (qLower) {
      list = list.filter(b => (b.title + ' ' + b.author + ' ' + b.isbn).toLowerCase().includes(qLower));
    }

    return res.status(200).json({ success: true, data: list });
  }

  if (method === 'POST') {
    const { id, isbn, action } = body;
    const book = store.books.find(b => b.id == id || b.isbn === isbn);

    if (book) {
      book.available = action === 'return' ? true : action === 'issue' ? false : !book.available;

      store.activities.unshift({
        text: `Library: "${book.title}" was ${book.available ? 'returned' : 'issued'}`,
        category: 'Library',
        icon: 'lib',
        tone: 'bl',
        time: 'just now'
      });

      return res.status(200).json({
        success: true,
        data: book,
        message: `Book "${book.title}" is now ${book.available ? 'Available' : 'Issued'}`
      });
    }

    return res.status(404).json({ success: false, message: 'Book not found' });
  }

  res.setHeader('Allow', ['GET', 'POST']);
  res.status(405).end(`Method ${method} Not Allowed`);
}
