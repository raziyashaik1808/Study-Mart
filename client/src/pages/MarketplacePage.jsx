import React, { useState, useEffect, useCallback } from 'react';
import { Search, SlidersHorizontal, X, ChevronDown } from 'lucide-react';
import api from '../utils/api';
import ProductCard from '../components/marketplace/ProductCard';

const CATEGORIES = ['All', 'Textbooks', 'Notebooks', 'Lab Equipment', 'Drawing Instruments', 'Calculators', 'Stationery', 'Lab Coats', 'Graph Books', 'Other'];
const CONDITIONS = ['All', 'Like New', 'Good', 'Fair', 'Worn'];
const SORTS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'oldest', label: 'Oldest First' },
];

export default function MarketplacePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    search: '', category: 'All', condition: 'All',
    minPrice: '', maxPrice: '', sort: 'newest',
  });
  const [searchInput, setSearchInput] = useState('');

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: 12,
        sort: filters.sort,
      };
      if (filters.search) params.search = filters.search;
      if (filters.category !== 'All') params.category = filters.category;
      if (filters.condition !== 'All') params.condition = filters.condition;
      if (filters.minPrice) params.minPrice = filters.minPrice;
      if (filters.maxPrice) params.maxPrice = filters.maxPrice;

      const res = await api.get('/products', { params });
      setProducts(res.data.products);
      setTotal(res.data.total);
      setPages(res.data.pages);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const handleSearch = (e) => {
    e.preventDefault();
    setFilters(f => ({ ...f, search: searchInput }));
    setPage(1);
  };

  const updateFilter = (key, value) => {
    setFilters(f => ({ ...f, [key]: value }));
    setPage(1);
  };

  const clearFilters = () => {
    setFilters({ search: '', category: 'All', condition: 'All', minPrice: '', maxPrice: '', sort: 'newest' });
    setSearchInput('');
    setPage(1);
  };

  const hasActiveFilters = filters.category !== 'All' || filters.condition !== 'All' || filters.minPrice || filters.maxPrice || filters.search;

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-black text-stone-900">Campus Marketplace</h1>
        <p className="text-stone-500 mt-1">Buy & sell second-hand stationery within VNR VJIET</p>
      </div>

      {/* Search bar */}
      <form onSubmit={handleSearch} className="flex gap-3 mb-5">
        <div className="flex-1 relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            placeholder="Search textbooks, calculators, lab equipment..."
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            className="w-full pl-11 pr-4 py-3 rounded-xl border border-stone-200 focus:border-orange-400 focus:ring-2 focus:ring-orange-100 outline-none text-sm bg-white"
          />
        </div>
        <button type="submit" className="px-5 py-3 bg-orange-500 text-white rounded-xl font-semibold text-sm hover:bg-orange-600 transition-colors">
          Search
        </button>
        <button
          type="button"
          onClick={() => setShowFilters(!showFilters)}
          className={`px-4 py-3 rounded-xl border text-sm font-medium flex items-center gap-2 transition-colors ${showFilters ? 'bg-orange-50 border-orange-200 text-orange-600' : 'bg-white border-stone-200 text-stone-600 hover:border-orange-200'}`}
        >
          <SlidersHorizontal size={16} />
          Filters
          {hasActiveFilters && <span className="w-2 h-2 bg-orange-500 rounded-full" />}
        </button>
      </form>

      {/* Filters panel */}
      {showFilters && (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 mb-5 animate-slide-up">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Category */}
            <div>
              <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wide mb-2">Category</label>
              <select
                value={filters.category}
                onChange={e => updateFilter('category', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:border-orange-400 outline-none"
              >
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            {/* Condition */}
            <div>
              <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wide mb-2">Condition</label>
              <select
                value={filters.condition}
                onChange={e => updateFilter('condition', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:border-orange-400 outline-none"
              >
                {CONDITIONS.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            {/* Price range */}
            <div>
              <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wide mb-2">Min Price (₹)</label>
              <input
                type="number"
                placeholder="0"
                value={filters.minPrice}
                onChange={e => updateFilter('minPrice', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 text-sm focus:border-orange-400 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wide mb-2">Max Price (₹)</label>
              <input
                type="number"
                placeholder="10000"
                value={filters.maxPrice}
                onChange={e => updateFilter('maxPrice', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 text-sm focus:border-orange-400 outline-none"
              />
            </div>
          </div>
          {hasActiveFilters && (
            <button onClick={clearFilters} className="mt-4 flex items-center gap-1.5 text-sm text-red-500 hover:text-red-600 font-medium">
              <X size={14} /> Clear all filters
            </button>
          )}
        </div>
      )}

      {/* Sort + count bar */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-stone-500">
          {loading ? 'Loading...' : `${total} item${total !== 1 ? 's' : ''} found`}
        </p>
        <div className="flex items-center gap-2">
          <ChevronDown size={14} className="text-stone-400" />
          <select
            value={filters.sort}
            onChange={e => updateFilter('sort', e.target.value)}
            className="text-sm border-0 bg-transparent text-stone-700 font-medium outline-none cursor-pointer"
          >
            {SORTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>

      {/* Category pills */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-5 scrollbar-hide">
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => updateFilter('category', cat)}
            className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition-all ${
              filters.category === cat
                ? 'bg-orange-500 text-white shadow-sm'
                : 'bg-white border border-stone-200 text-stone-600 hover:border-orange-200 hover:text-orange-600'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Product grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-stone-200 overflow-hidden animate-pulse">
              <div className="aspect-[4/3] bg-stone-100" />
              <div className="p-4 space-y-2">
                <div className="h-3 bg-stone-100 rounded w-1/3" />
                <div className="h-4 bg-stone-100 rounded w-3/4" />
                <div className="h-6 bg-stone-100 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">📚</div>
          <h3 className="text-xl font-bold text-stone-900 mb-2">No items found</h3>
          <p className="text-stone-500">Try adjusting your search or filters</p>
          {hasActiveFilters && (
            <button onClick={clearFilters} className="mt-4 text-orange-500 font-medium hover:text-orange-600">
              Clear all filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.map(p => <ProductCard key={p._id} product={p} />)}
          </div>

          {/* Pagination */}
          {pages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-4 py-2 rounded-xl border border-stone-200 text-sm font-medium disabled:opacity-40 hover:border-orange-200 transition-colors"
              >
                Previous
              </button>
              {Array.from({ length: pages }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`w-9 h-9 rounded-xl text-sm font-medium transition-all ${
                    page === p ? 'bg-orange-500 text-white' : 'border border-stone-200 text-stone-600 hover:border-orange-200'
                  }`}
                >
                  {p}
                </button>
              ))}
              <button
                onClick={() => setPage(p => Math.min(pages, p + 1))}
                disabled={page === pages}
                className="px-4 py-2 rounded-xl border border-stone-200 text-sm font-medium disabled:opacity-40 hover:border-orange-200 transition-colors"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
