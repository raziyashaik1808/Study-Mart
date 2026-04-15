import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Star, Package, Flag, Calendar } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/marketplace/ProductCard';

export default function ProfilePage() {
  const { id } = useParams();
  const { user: me } = useAuth();
  const [profile, setProfile] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reported, setReported] = useState(false);

  const isOwn = id === me?._id?.toString() || id === me?._id;

  useEffect(() => {
    Promise.all([
      api.get(`/users/${id}`),
      api.get(`/products/seller/${id}`),
    ]).then(([userRes, prodRes]) => {
      setProfile(userRes.data.user);
      setProducts(prodRes.data.products);
    }).finally(() => setLoading(false));
  }, [id]);

  const handleReport = async () => {
    const reason = window.prompt('Please state the reason for reporting:');
    if (!reason) return;
    try {
      await api.post(`/users/${id}/report`, { reason });
      setReported(true);
      alert('User reported. Our team will review.');
    } catch {}
  };

  if (loading) return (
    <div className="animate-pulse space-y-4">
      <div className="h-32 bg-stone-100 rounded-2xl" />
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {[1,2,3].map(i => <div key={i} className="aspect-[4/3] bg-stone-100 rounded-2xl" />)}
      </div>
    </div>
  );

  if (!profile) return (
    <div className="text-center py-20">
      <p className="text-stone-500">User not found.</p>
      <Link to="/marketplace" className="text-orange-500">← Back to Marketplace</Link>
    </div>
  );

  const availableProducts = products.filter(p => p.status === 'available');
  const soldProducts = products.filter(p => p.status === 'completed');

  return (
    <div>
      {/* Profile header */}
      <div className="bg-white rounded-3xl border border-stone-200 p-6 mb-6">
        <div className="flex items-start gap-5">
          <div className="w-20 h-20 bg-gradient-to-br from-orange-400 to-orange-600 rounded-2xl flex items-center justify-center text-white text-3xl font-black shadow-lg">
            {profile.name?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-2xl font-black text-stone-900">{profile.name}</h1>
                <p className="text-stone-500">{profile.branch} · Year {profile.year} · VNR VJIET</p>
              </div>
              {!isOwn && !reported && (
                <button onClick={handleReport} className="flex items-center gap-1.5 text-xs text-stone-400 hover:text-red-500 transition-colors">
                  <Flag size={13} />
                  Report
                </button>
              )}
            </div>

            <div className="flex items-center gap-4 mt-3">
              {profile.rating?.count > 0 ? (
                <div className="flex items-center gap-1.5">
                  <div className="flex">
                    {[1,2,3,4,5].map(s => (
                      <Star key={s} size={14} className={s <= Math.round(profile.rating.average) ? 'fill-amber-400 text-amber-400' : 'text-stone-200'} />
                    ))}
                  </div>
                  <span className="text-sm font-semibold text-stone-700">{profile.rating.average}</span>
                  <span className="text-sm text-stone-400">({profile.rating.count} reviews)</span>
                </div>
              ) : (
                <span className="text-sm text-stone-400">No ratings yet</span>
              )}
              {profile.isOnline ? (
                <span className="flex items-center gap-1.5 text-sm text-green-600 font-medium">
                  <span className="w-2 h-2 bg-green-500 rounded-full" />
                  Online now
                </span>
              ) : (
                <span className="text-sm text-stone-400">
                  {profile.lastSeen && `Last seen ${formatDistanceToNow(new Date(profile.lastSeen), { addSuffix: true })}`}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mt-5 pt-5 border-t border-stone-100">
          <div className="text-center">
            <p className="text-2xl font-black text-stone-900">{availableProducts.length}</p>
            <p className="text-xs text-stone-500">Active Listings</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-black text-stone-900">{soldProducts.length}</p>
            <p className="text-xs text-stone-500">Items Sold</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-black text-stone-900">{profile.rating?.count || 0}</p>
            <p className="text-xs text-stone-500">Reviews</p>
          </div>
        </div>
      </div>

      {/* Listings */}
      {availableProducts.length > 0 && (
        <div>
          <h2 className="text-xl font-bold text-stone-900 mb-4 flex items-center gap-2">
            <Package size={18} className="text-orange-500" />
            Active Listings
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {availableProducts.map(p => <ProductCard key={p._id} product={p} />)}
          </div>
        </div>
      )}

      {availableProducts.length === 0 && (
        <div className="text-center py-16 bg-white rounded-2xl border border-stone-200">
          <div className="text-4xl mb-3">📦</div>
          <p className="text-stone-500">No active listings right now.</p>
          {isOwn && (
            <Link to="/sell" className="mt-3 inline-block text-orange-500 font-semibold hover:text-orange-600">
              + Create a Listing
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
