import { useState } from 'react';
import { BookMarked, Pencil, Plus, Trash2 } from 'lucide-react';
import { categoryService } from '../services/index.js';
import { useFetch } from '../hooks/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';
import Button from '../components/ui/Button.jsx';
import Modal from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import { Input, Textarea } from '../components/ui/Field.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States.jsx';
import { validateCategory } from '../utils/validation.js';

const blank = { name: '', description: '', color: '#0d9488' };

export default function CategoriesPage() {
  const toast = useToast();
  const [editing, setEditing] = useState(null);
  const [values, setValues] = useState(blank);
  const [errors, setErrors] = useState({});
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const categories = useFetch(() => categoryService.list(), []);
  const list = categories.data?.data?.categories || [];

  const openCreate = () => { setEditing({}); setValues(blank); setErrors({}); };
  const openEdit = (category) => { setEditing(category); setValues({ name: category.name, description: category.description || '', color: category.color }); setErrors({}); };

  const save = async () => {
    const found = validateCategory(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      if (editing._id) await categoryService.update(editing._id, values);
      else await categoryService.create(values);
      toast.success(editing._id ? 'Category updated' : 'Category created');
      setEditing(null);
      categories.refresh();
    } catch (error) {
      setErrors(Object.fromEntries((error.errors || []).map((item) => [item.field, item.message])));
      toast.error(error.message);
    } finally { setBusy(false); }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await categoryService.remove(deleting._id);
      toast.success('Category deleted');
      setDeleting(null);
      categories.refresh();
    } catch (error) { toast.error(error.message); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="page-title">Categories</h1><p className="mt-1 text-sm text-muted">Organise the catalog into meaningful sections.</p></div>
        <Button onClick={openCreate}><Plus size={16} /> New category</Button>
      </div>

      {categories.loading ? <LoadingState label="Loading categories…" rows={4} /> : categories.error ? <ErrorState message={categories.error.message} onRetry={categories.refresh} /> : list.length === 0 ? (
        <EmptyState icon={BookMarked} title="No categories yet" description="Create a category before adding books to the catalog." action={<Button onClick={openCreate}>Create category</Button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((category) => (
            <div key={category._id} className="card p-5">
              <div className="flex items-start justify-between">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-white" style={{ backgroundColor: category.color }}><BookMarked size={20} /></span>
                <div className="flex gap-1"><Button variant="ghost" size="sm" onClick={() => openEdit(category)} aria-label="Edit category"><Pencil size={14} /></Button><Button variant="ghost" size="sm" className="text-rose-600 dark:text-rose-400" onClick={() => setDeleting(category)} aria-label="Delete category"><Trash2 size={14} /></Button></div>
              </div>
              <h2 className="mt-4 font-display text-lg font-semibold text-ink">{category.name}</h2>
              <p className="mt-1 text-sm text-muted">{category.description || 'No description provided.'}</p>
              <p className="mt-4 border-t border-line pt-3 text-xs font-semibold text-brand-700 dark:text-brand-300">{category.bookCount} {category.bookCount === 1 ? 'book' : 'books'} in this category</p>
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?._id ? 'Edit category' : 'New category'} description="Give readers a clear way to browse the collection."
        footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={save} loading={busy}>{editing?._id ? 'Save changes' : 'Create category'}</Button></>}>
        <div className="space-y-4">
          <Input id="categoryName" label="Name" value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} error={errors.name} placeholder="e.g. Biography" />
          <Textarea id="categoryDescription" label="Description" value={values.description} onChange={(event) => setValues({ ...values, description: event.target.value })} error={errors.description} placeholder="What belongs in this section?" />
          <div><label className="label" htmlFor="categoryColor">Color</label><div className="flex items-center gap-3"><input id="categoryColor" type="color" value={values.color} onChange={(event) => setValues({ ...values, color: event.target.value })} className="h-10 w-14 cursor-pointer rounded border border-line bg-surface p-1" /><span className="text-xs text-muted">Used on the category badge.</span></div>{errors.color && <p className="mt-1 text-xs text-rose-600">{errors.color}</p>}</div>
        </div>
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={remove} title="Delete this category?" message={`"${deleting?.name || ''}" can only be deleted when it contains no books.`} confirmLabel="Delete category" loading={busy} />
    </div>
  );
}
