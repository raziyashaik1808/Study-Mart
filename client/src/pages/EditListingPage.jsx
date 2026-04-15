import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Upload, X, AlertCircle } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = ['Textbooks', 'Notebooks', 'Lab Equipment', 'Drawing Instruments', 'Calculators', 'Stationery', 'Lab Coats', 'Graph Books', 'Other'];
const CONDITIONS = ['Like New', 'Good', 'Fair', 'Worn'];

export default function EditListingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [form, setForm] = useState({ title: '', description: '', price: '', condition: '', category: '', tags: '' });
  const [images, setImages] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    api.get(`/products/${id}`).then(res => {
      const p = res.data.product;
      if (p.seller._id !== user._id && p.seller._id?.toString() !== user._id?.toString()) {
        navigate('/dashboard');
        return;
      }
      setForm({
        title: p.title, description: p.description, price: p.price,
        condition: p.condition, category: p.category,
        tags: p.tags?.join(', ') || '',
      });
      setImages(p.images || []);
    }).finally(() => setFetching(false));
  }, [id]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    files.slice(0, 4 - images.length).forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => setImages(prev => [...prev, reader.result]);
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.put(`/products/${id}`, {
        ...form,
        price: parseFloat(form.price),
        images,
        tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
      });
      navigate(`/product/${id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <div className="text-center py-10 text-stone-400">Loading...</div>;

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-black text-stone-900 mb-6">Edit Listing</h1>
      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 mb-5 text-sm">
          <AlertCircle size={15} /> {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Images */}
        <div className="bg-white rounded-2xl border border-stone-200 p-5">
          <h3 className="font-bold text-stone-900 mb-3">Photos</h3>
          <div className="grid grid-cols-4 gap-3">
            {images.map((img, i) => (
              <div key={i} className="aspect-square relative rounded-xl overflow-hidden bg-stone-100">
                <img src={img} alt="" className="w-full h-full object-cover" />
                <button type="button" onClick={() => setImages(prev => prev.filter((_, idx) => idx !== i))}
                  className="absolute top-1 right-1 w-5 h-5 bg-black/60 text-white rounded-full flex items-center justify-center">
                  <X size={11} />
                </button>
              </div>
            ))}
            {images.length < 4 && (
              <label className="aspect-square rounded-xl border-2 border-dashed border-stone-300 hover:border-orange-400 flex flex-col items-center justify-center cursor-pointer">
                <Upload size={20} className="text-stone-400 mb-1" />
                <span className="text-xs text-stone-400">Add</span>
                <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
              </label>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">Title</label>
            <input name="title" value={form.title} onChange={handleChange} required
              className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-orange-400 outline-none text-sm" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">Description</label>
            <textarea name="description" value={form.description} onChange={handleChange} required rows={4}
              className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-orange-400 outline-none text-sm resize-none" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">Category</label>
              <select name="category" value={form.category} onChange={handleChange}
                className="w-full px-4 py-3 rounded-xl border border-stone-200 outline-none text-sm bg-white">
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">Condition</label>
              <select name="condition" value={form.condition} onChange={handleChange}
                className="w-full px-4 py-3 rounded-xl border border-stone-200 outline-none text-sm bg-white">
                {CONDITIONS.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">Price (₹)</label>
            <input name="price" type="number" value={form.price} onChange={handleChange} required min="1"
              className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-orange-400 outline-none text-sm" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">Tags</label>
            <input name="tags" value={form.tags} onChange={handleChange}
              className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-orange-400 outline-none text-sm" />
          </div>
        </div>

        <div className="flex gap-3">
          <button type="submit" disabled={loading}
            className="flex-1 py-3.5 bg-orange-500 text-white font-bold rounded-xl hover:bg-orange-600 disabled:opacity-50 transition-colors">
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
          <button type="button" onClick={() => navigate(-1)}
            className="px-6 py-3.5 bg-stone-100 text-stone-700 rounded-xl font-medium hover:bg-stone-200">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
