import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import User from '../models/User.js';
import Category from '../models/Category.js';
import Book from '../models/Book.js';
import Loan from '../models/Loan.js';
import ActivityLog from '../models/ActivityLog.js';
import Notification from '../models/Notification.js';
import SystemSetting from '../models/SystemSetting.js';
import { config } from '../config/env.js';
import { logger } from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '..', '.env') });

if (config.nodeEnv === 'production'
  && (!process.env.SEED_ADMIN_PASSWORD || !process.env.SEED_LIBRARIAN_PASSWORD || !process.env.SEED_MEMBER_PASSWORD)) {
  throw new Error('Set SEED_ADMIN_PASSWORD, SEED_LIBRARIAN_PASSWORD and SEED_MEMBER_PASSWORD before seeding in production');
}

const DAY = 86_400_000;

const users = [
  { name: 'Avery Admin', email: 'admin@libratrack.demo', role: 'admin', password: process.env.SEED_ADMIN_PASSWORD || 'Admin@12345', phone: '+1 555 010 1001' },
  { name: 'Jordan Lee', email: 'librarian@libratrack.demo', role: 'librarian', password: process.env.SEED_LIBRARIAN_PASSWORD || 'Librarian@12345', phone: '+1 555 010 1002' },
  { name: 'Mia Reader', email: 'member@libratrack.demo', role: 'member', password: process.env.SEED_MEMBER_PASSWORD || 'Member@12345', phone: '+1 555 010 1003' },
  { name: 'Noah Brooks', email: 'noah@libratrack.demo', role: 'member', password: 'Member@12345', phone: '+1 555 010 1004' },
  { name: 'Sofia Chen', email: 'sofia@libratrack.demo', role: 'member', password: 'Member@12345', phone: '+1 555 010 1005' },
];

const categories = [
  { name: 'Fiction', description: 'Novels, short stories and literary works', color: '#0d9488' },
  { name: 'Science & Technology', description: 'Computing, engineering and the natural sciences', color: '#2563eb' },
  { name: 'History', description: 'Historical research, biography and archaeology', color: '#b45309' },
  { name: 'Business', description: 'Management, economics and professional skills', color: '#7c3aed' },
  { name: 'Children', description: 'Books for younger readers', color: '#db2777' },
];

const books = [
  { title: 'Matilda', author: 'Roald Dahl', isbn: '9780140328721', category: 'Fiction', publisher: 'Penguin', publishedYear: 1988, shelf: 'A-12', copiesTotal: 4, coverColor: '#0f766e', description: 'A brilliant young girl discovers her extraordinary abilities.' },
  { title: 'The Hobbit', author: 'J. R. R. Tolkien', isbn: '9780261103344', category: 'Fiction', publisher: 'HarperCollins', publishedYear: 1937, shelf: 'A-04', copiesTotal: 3, coverColor: '#b45309', description: 'Bilbo Baggins joins an unexpected adventure.' },
  { title: 'To Kill a Mockingbird', author: 'Harper Lee', isbn: '9780061120084', category: 'Fiction', publisher: 'Harper Perennial', publishedYear: 1960, shelf: 'A-09', copiesTotal: 3, coverColor: '#334155', description: 'A classic story of justice and childhood in the American South.' },
  { title: '1984', author: 'George Orwell', isbn: '9780451524935', category: 'Fiction', publisher: 'Signet', publishedYear: 1949, shelf: 'A-15', copiesTotal: 5, coverColor: '#be123c', description: 'A dystopian vision of surveillance and conformity.' },
  { title: 'Pride and Prejudice', author: 'Jane Austen', isbn: '9780141439518', category: 'Fiction', publisher: 'Penguin Classics', publishedYear: 1813, shelf: 'A-02', copiesTotal: 3, coverColor: '#1d4ed8', description: 'Elizabeth Bennet navigates manners, society and love.' },
  { title: 'Clean Code', author: 'Robert C. Martin', isbn: '9780132350884', category: 'Science & Technology', publisher: 'Prentice Hall', publishedYear: 2008, shelf: 'T-21', copiesTotal: 4, coverColor: '#0f172a', description: 'A handbook of agile software craftsmanship.' },
  { title: 'A Brief History of Time', author: 'Stephen Hawking', isbn: '9780553380163', category: 'Science & Technology', publisher: 'Bantam', publishedYear: 1988, shelf: 'T-07', copiesTotal: 2, coverColor: '#4338ca', description: 'An accessible journey through cosmology and spacetime.' },
  { title: 'Design Patterns', author: 'Erich Gamma', isbn: '9780201633610', category: 'Science & Technology', publisher: 'Addison-Wesley', publishedYear: 1994, shelf: 'T-14', copiesTotal: 2, coverColor: '#334155', description: 'Elements of reusable object-oriented software.' },
  { title: 'The Elements of Style', author: 'Strunk & White', isbn: '9780205309023', category: 'Science & Technology', publisher: 'Pearson', publishedYear: 1959, shelf: 'T-03', copiesTotal: 3, coverColor: '#047857', description: 'Concise guidance on clear, direct writing.' },
  { title: 'The Sixth Extinction', author: 'Elizabeth Kolbert', isbn: '9781250064115', category: 'History', publisher: 'Henry Holt', publishedYear: 2014, shelf: 'H-11', copiesTotal: 2, coverColor: '#166534', description: 'A Pulitzer-winning account of Earth’s changing ecosystems.' },
  { title: 'The Giving Tree', author: 'Shel Silverstein', isbn: '9780060256654', category: 'Children', publisher: 'HarperCollins', publishedYear: 1964, shelf: 'C-05', copiesTotal: 4, coverColor: '#65a30d', description: 'A timeless story about generosity and friendship.' },
  { title: 'Good to Great', author: 'Jim Collins', isbn: '9780066620992', category: 'Business', publisher: 'Harper Business', publishedYear: 2001, shelf: 'B-08', copiesTotal: 3, coverColor: '#7c3aed', description: 'Why some companies make the leap and others do not.' },
];

async function seed() {
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10000 });
  logger.info('Seeding database...');

  await SystemSetting.findOneAndUpdate(
    { key: 'global' },
    { $setOnInsert: { key: 'global', libraryName: 'LibraTrack Public Library' } },
    { upsert: true },
  );

  const userDocs = {};
  for (const data of users) {
    let user = await User.findOne({ email: data.email });
    if (!user) user = await User.create(data);
    userDocs[data.role === 'member' && data.email === 'member@libratrack.demo' ? 'mainMember' : data.role] = user;
  }
  // Keep the three demo member accounts accessible by name for loan samples.
  userDocs.noah = await User.findOne({ email: 'noah@libratrack.demo' });
  userDocs.sofia = await User.findOne({ email: 'sofia@libratrack.demo' });

  const categoryDocs = {};
  for (const data of categories) {
    let category = await Category.findOne({ name: data.name });
    if (!category) category = await Category.create({ ...data, createdBy: userDocs.admin._id });
    categoryDocs[data.name] = category;
  }

  const bookDocs = {};
  for (const data of books) {
    let book = await Book.findOne({ isbn: data.isbn });
    if (!book) {
      book = await Book.create({
        ...data,
        category: categoryDocs[data.category]._id,
        copiesAvailable: data.copiesTotal,
        addedBy: userDocs.librarian._id,
      });
    }
    bookDocs[data.title] = book;
  }

  if ((await Loan.countDocuments()) === 0) {
    const admin = userDocs.admin;
    const librarian = userDocs.librarian;
    const member = userDocs.mainMember;
    const samples = [
      { user: member, book: 'Clean Code', issuedDaysAgo: 2, period: 14 },
      { user: member, book: '1984', issuedDaysAgo: 18, period: 14 }, // overdue
      { user: member, book: 'Matilda', issuedDaysAgo: 120, period: 14, returned: true },
      { user: member, book: 'The Hobbit', issuedDaysAgo: 90, period: 14, returned: true },
      { user: userDocs.noah, book: 'Design Patterns', issuedDaysAgo: 1, period: 14 },
      { user: userDocs.noah, book: 'The Giving Tree', issuedDaysAgo: 40, period: 14, returned: true },
      { user: userDocs.sofia, book: 'Pride and Prejudice', issuedDaysAgo: 4, period: 14 },
      { user: userDocs.sofia, book: 'Good to Great', issuedDaysAgo: 16, period: 14, returned: true },
      { user: member, book: 'A Brief History of Time', issuedDaysAgo: 3, period: 14 },
      { user: userDocs.noah, book: 'The Sixth Extinction', issuedDaysAgo: 5, period: 14 },
    ];
    for (const sample of samples) {
      const issuedAt = new Date(Date.now() - sample.issuedDaysAgo * DAY);
      const dueDate = new Date(issuedAt.getTime() + sample.period * DAY);
      const returnedAt = sample.returned ? new Date(dueDate.getTime() - 2 * DAY) : null;
      const loan = await Loan.create({
        user: sample.user._id,
        userName: sample.user.name,
        book: bookDocs[sample.book]._id,
        bookTitle: sample.book,
        issuedAt,
        dueDate,
        returnedAt,
        status: sample.returned ? 'returned' : 'active',
        issuedBy: librarian._id,
        returnedBy: sample.returned ? librarian._id : null,
        fineAmount: 0,
      });
      // Only active loans remove a copy from the shelf; returned samples must not.
      if (!sample.returned) await Book.updateOne({ _id: loan.book }, { $inc: { copiesAvailable: -1 } });
      await Notification.create({
        user: sample.user._id,
        title: sample.returned ? 'Book returned' : 'Book borrowed',
        message: sample.returned ? `You returned "${sample.book}".` : `"${sample.book}" is due on ${dueDate.toLocaleDateString()}.`,
        type: sample.returned ? 'return' : 'loan',
        read: sample.issuedDaysAgo > 10,
        link: '/app/loans',
        createdAt: issuedAt,
      });
    }
    await ActivityLog.create({
      actor: librarian._id, actorName: librarian.name, action: 'SEED_DATA', entity: 'System',
      description: 'Loaded demo library data',
    });
    logger.success(`Created ${samples.length} sample loans`);
  }

  logger.success('Seed complete. Demo accounts:');
  logger.info(`  admin@libratrack.demo    / ${process.env.SEED_ADMIN_PASSWORD || 'Admin@12345'}`);
  logger.info(`  librarian@libratrack.demo / ${process.env.SEED_LIBRARIAN_PASSWORD || 'Librarian@12345'}`);
  logger.info(`  member@libratrack.demo   / ${process.env.SEED_MEMBER_PASSWORD || 'Member@12345'}`);
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  logger.error('Seed failed:', error.message);
  await mongoose.disconnect();
  process.exit(1);
});
