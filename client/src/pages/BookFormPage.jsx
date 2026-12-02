import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { bookService, categoryService } from '../services/index.js';
import { useFetch } from '../hooks/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';
import Button from '../components/ui/Button.jsx';
import { Input, Select, Textarea } from '../components/ui/Field.jsx';
import { ErrorState, LoadingState } from '../components/ui/States.jsx';
import { validateBook } from '../utils/validation.js';

const empty = {
  title: '', author: '', isbn: '', category: '', description: '', publisher: '',
  publishedYear: '', shelf: 'General', copiesTotal: 1, coverColor: '#0f766e',
};

export default function BookFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const categories = useFetch(() => categoryService.list(), []);
  const book = useFetch(() => (editing ? bookService.get(id) : Promise.resolve(null)), [id, editing]);

  useEffect(() => {
    const item = book.data?.data?.book;
    if (!item) return;
    setValues({
      title: item.title || '', author: item.author || '', isbn: item.isbn || '', category: item.category?._id || item.category || '',
      description: item.description || '', publisher: item.publisher || '', publishedYear: item.publishedYear || '',
      shelf: item.shelf || 'General', copiesTotal: item.copiesTotal, coverColor: item.coverColor || '#0f766e',
    });
  }, [book.data]);

  const update = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const found = validateBook(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const payload = {
        ...values,
        publishedYear: values.publishedYear ? Number(values.publishedYear) : null,
        copiesTotal: Number(values.copiesTotal),
      };
      const response = editing ? await bookService.update(id, payload) : await bookService.create(payload);
      toast.success(editing ? 'Book details updated' : 'Book added to the catalog');
      navigate(`/app/books/${response.data.book._id}`);
    } catch (error) {
      toast.error(error.message);
      setErrors(Object.fromEntries((error.errors || []).map((item) => [item.field, item.message])));
    } finally { setBusy(false); }
  };

  if (editing && book.loading) return <LoadingState label="Loading book details…" />;
  if (editing && book.error) return <ErrorState message={book.error.message} onRetry={book.refresh} />;

  return (
    <div className="mx-auto max-w-4xl space-y-5 animate-fade-in">
      <div>
        <Link to={editing ? `/app/books/${id}` : '/app/books'} className="btn-ghost px-1"><ArrowLeft size={16} /> Back</Link>
        <h1 className="page-title mt-3">{editing ? 'Edit book' : 'Add a book'}</h1>
        <p className="mt-1 text-sm text-muted">{editing ? 'Update catalog information and copy counts.' : 'Add a new title to the library catalog.'}</p>
      </div>

      {categories.error && <ErrorState message={`Categories could not be loaded: ${categories.error.message}`} onRetry={categories.refresh} />}

      <form onSubmit={submit} noValidate className="card space-y-6 p-5 sm:p-7">
        {errors.form && <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-300">{errors.form}</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Input id="title" label="Title" value={values.title} onChange={update('title')} error={errors.title} placeholder="e.g. The Hobbit" />
          <Input id="author" label="Author" value={values.author} onChange={update('author')} error={errors.author} placeholder="e.g. J. R. R. Tolkien" />
          <Input id="isbn" label="ISBN" value={values.isbn} onChange={update('isbn')} error={errors.isbn} placeholder="9780261103344" />
          <Select id="category" label="Category" value={values.category} onChange={update('category')} error={errors.category}>
            <option value="">Select a category…</option>
            {(categories.data?.data?.categories || []).map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
          </Select>
          <Input id="publisher" label="Publisher" value={values.publisher} onChange={update('publisher')} placeholder="Optional" />
          <Input id="publishedYear" label="Publication year" type="number" min="1450" max="2100" value={values.publishedYear} onChange={update('publishedYear')} error={errors.publishedYear} placeholder="Optional" />
          <Input id="shelf" label="Shelf location" value={values.shelf} onChange={update('shelf')} placeholder="e.g. A-12" />
          <Input id="copiesTotal" label="Total copies" type="number" min="1" max="1000" value={values.copiesTotal} onChange={update('copiesTotal')} error={errors.copiesTotal} hint={editing ? 'Available copies are recalculated from active loans.' : 'All copies start as available.'} />
        </div>
        <div>
          <label className="label" htmlFor="coverColor">Cover color</label>
          <div className="flex items-center gap-3">
            <input id="coverColor" type="color" value={values.coverColor} onChange={update('coverColor')} className="h-10 w-14 cursor-pointer rounded border border-line bg-surface p-1" />
            <span className="text-xs text-muted">Used for the book spine in the catalog.</span>
          </div>
        </div>
        <Textarea id="description" label="Description" value={values.description} onChange={update('description')} placeholder="A short summary of the book…" />
        <div className="flex justify-end gap-2 border-t border-line pt-5">
          <Link to={editing ? `/app/books/${id}` : '/app/books'} className="btn-secondary">Cancel</Link>
          <Button type="submit" loading={busy}><Save size={16} /> {editing ? 'Save changes' : 'Add book'}</Button>
        </div>
      </form>
    </div>
  );
}
