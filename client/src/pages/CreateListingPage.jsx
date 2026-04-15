import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, X, AlertCircle, Info } from 'lucide-react';
import api from '../utils/api';

const CATEGORIES = ['Textbooks', 'Notebooks', 'Lab Equipment', 'Drawing Instruments', 'Calculators', 'Stationery', 'Lab Coats', 'Graph Books', 'Other'];
const CONDITIONS = ['Like New', 'Good', 'Fair', 'Worn'];
const COMMISSION_RATE = 3;

export default function CreateListingPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', description: '', price: '', condition: '', category: '', tags: '' });
  const [images, setImages] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    files.slice(0, 4 - images.length).forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImages(prev => [...prev, reader.result]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (i) => setImages(prev => prev.filter((_, idx) => idx !== i));

  const commission = form.price ? Math.round((parseFloat(form.price) * COMMISSION_RATE) / 100) : 0;
  const total = form.price ? parseFloat(form.price) + commission : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title || !form.description || !form.price || !form.condition || !form.category) {
      setError('Please fill in all required fields');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        ...form,
        price: parseFloat(form.price),
        images,
        tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
      };
      const res = await api.post('/products', payload);
      navigate(`/product/${res.data.product._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create listing');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-black text-stone-900 mb-2">List an Item</h1>
      <p className="text-stone-500 mb-6">Sell your second-hand stationery to fellow students</p>

      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 mb-5 text-sm">
          <AlertCircle size={15} className="shrink-0" /> {error}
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
                <button
                  type="button"
                  onClick={() => removeImage(i)}
                  className="absolute top-1 right-1 w-5 h-5 bg-black/60 text-white rounded-full flex items-center justify-center hover:bg-black"
                >
                  <X size={11} />
                </button>
                {i === 0 && (
                  <span className="absolute bottom-1 left-1 bg-orange-500 text-white text-xs px-1.5 py-0.5 rounded-md font-medium">Main</span>
                )}
              </div>
            ))}
            {images.length < 4 && (
              <label className="aspect-square rounded-xl border-2 border-dashed border-stone-300 hover:border-orange-400 flex flex-col items-center justify-center cursor-pointer transition-colors bg-stone-50 hover:bg-orange-50">
                <Upload size={20} className="text-stone-400 mb-1" />
                <span className="text-xs text-stone-400">Add Photo</span>
                <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
              </label>
            )}
          </div>
          <p className="text-xs text-stone-400 mt-2">Upload up to 4 photos. First photo is the main image.</p>
        </div>

        {/* Basic Info */}
        <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
          <h3 className="font-bold text-stone-900">Item Details</h3>
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">Title *</label>
            <input name="title" value={form.title} onChange={handleChange} required
              placeholder="e.g. Engineering Mathematics Vol 2"
              className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-orange-400 focus:ring-2 focus:ring-orange-100 outline-none text-sm" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">Description *</label>
            <textarea name="description" value={form.description} onChange={handleChange} required
              rows={4} placeholder="Describe the item's condition, edition, any notes/highlights inside..."
              className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-orange-400 focus:ring-2 focus:ring-orange-100 outline-none text-sm resize-none" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">Category *</label>
              <select name="category" value={form.category} onChange={handleChange} required
                className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-orange-400 outline-none text-sm bg-white">
                <option value="">Select category</option>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">Condition *</label>
              <select name="condition" value={form.condition} onChange={handleChange} required
                className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-orange-400 outline-none text-sm bg-white">
                <option value="">Select condition</option>
                {CONDITIONS.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">Tags</label>
            <input name="tags" value={form.tags} onChange={handleChange}
              placeholder="maths, 2nd year, cse (comma separated)"
              className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-orange-400 focus:ring-2 focus:ring-orange-100 outline-none text-sm" />
          </div>
        </div>

        {/* Pricing */}
        <div className="bg-white rounded-2xl border border-stone-200 p-5">
          <h3 className="font-bold text-stone-900 mb-4">Pricing</h3>
          <div className="mb-4">
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">Your Asking Price (₹) *</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-500 font-semibold">₹</span>
              <input name="price" type="number" value={form.price} onChange={handleChange} required min="1" max="50000"
                placeholder="0"
                className="w-full pl-8 pr-4 py-3 rounded-xl border border-stone-200 focus:border-orange-400 focus:ring-2 focus:ring-orange-100 outline-none text-sm" />
            </div>
          </div>

          {form.price && (
            <div className="bg-orange-50 border border-orange-100 rounded-xl p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-stone-600">Item Price</span>
                <span className="font-semibold">₹{parseFloat(form.price).toFixed(0)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-stone-500 flex items-center gap-1">
                  Platform Fee ({COMMISSION_RATE}%)
                  <Info size={12} className="text-stone-400" />
                </span>
                <span className="text-stone-500">₹{commission}</span>
              </div>
              <div className="border-t border-orange-200 pt-2 flex justify-between">
                <span className="font-bold text-stone-900">Buyer Pays</span>
                <span className="font-black text-orange-600 text-lg">₹{total.toFixed(0)}</span>
              </div>
              <p className="text-xs text-stone-400">Fee helps maintain Studymart. Payment collected offline.</p>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-4 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-black rounded-2xl transition-colors shadow-sm text-base"
        >
          {loading ? 'Publishing...' : '🚀 Publish Listing'}
        </button>
      </form>
    </div>
  );
}
