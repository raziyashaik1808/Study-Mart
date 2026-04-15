import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Package, ShoppingBag, TrendingUp, Plus, Edit, Trash2, CheckCircle, Clock, AlertCircle, Star } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const tabs = [
  { key: 'listings', label: 'My Listings', icon: Package },
  { key: 'purchases', label: 'My Purchases', icon: ShoppingBag },
  { key: 'sales', label: 'My Sales', icon: TrendingUp },
];

const statusColors = {
  available: 'bg-green-100 text-green-700',
  reserved: 'bg-orange-100 text-orange-700',
  payment_pending: 'bg-yellow-100 text-yellow-700',
  completed: 'bg-stone-100 text-stone-600',
  pending: 'bg-blue-100 text-blue-700',
  cancelled: 'bg-red-100 text-red-700',
};

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('listings');
  const [listings, setListings] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState('');
  const [ratingModal, setRatingModal] = useState(null);
  const [rating, setRating] = useState(5);
  const [review, setReview] = useState('');

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'listings') {
        const res = await api.get(`/products/seller/${user._id}`);
        setListings(res.data.products);
      } else if (activeTab === 'purchases') {
        const res = await api.get('/orders/my-purchases');
        setPurchases(res.data.orders);
      } else if (activeTab === 'sales') {
        const res = await api.get('/orders/my-sales');
        setSales(res.data.orders);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this listing?')) return;
    await api.delete(`/products/${id}`);
    setListings(prev => prev.filter(p => p._id !== id));
  };

  const handleMarkPaid = async (orderId) => {
    setActionLoading(orderId);
    try {
      await api.post(`/orders/${orderId}/mark-paid`);
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error');
    } finally {
      setActionLoading('');
    }
  };

  const handleConfirmPayment = async (orderId) => {
    setActionLoading(orderId);
    try {
      await api.post(`/orders/${orderId}/confirm-payment`);
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error');
    } finally {
      setActionLoading('');
    }
  };

  const handleRating = async () => {
    if (!ratingModal) return;
    try {
      await api.post(`/orders/${ratingModal._id}/rate`, { rating, review });
      setRatingModal(null);
      setRating(5);
      setReview('');
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error');
    }
  };

  const Skeleton = () => (
    <div className="space-y-3">
      {[1, 2, 3].map(i => (
        <div key={i} className="bg-white rounded-2xl border border-stone-200 p-4 animate-pulse flex gap-4">
          <div className="w-16 h-16 bg-stone-100 rounded-xl" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-stone-100 rounded w-1/2" />
            <div className="h-3 bg-stone-100 rounded w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-black text-stone-900">Dashboard</h1>
          <p className="text-stone-500 mt-1">Welcome back, {user?.name?.split(' ')[0]}!</p>
        </div>
        <Link
          to="/sell"
          className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-xl text-sm font-bold hover:bg-orange-600 transition-colors shadow-sm"
        >
          <Plus size={16} />
          New Listing
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-stone-100 p-1 rounded-2xl mb-6">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold transition-all ${
              activeTab === key
                ? 'bg-white text-stone-900 shadow-sm'
                : 'text-stone-500 hover:text-stone-700'
            }`}
          >
            <Icon size={15} />
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? <Skeleton /> : (
        <>
          {/* My Listings */}
          {activeTab === 'listings' && (
            <div>
              {listings.length === 0 ? (
                <div className="text-center py-20">
                  <div className="text-5xl mb-3">📦</div>
                  <h3 className="font-bold text-stone-900 mb-1">No listings yet</h3>
                  <p className="text-stone-500 text-sm mb-4">Start selling your old textbooks and stationery!</p>
                  <Link to="/sell" className="px-5 py-2.5 bg-orange-500 text-white rounded-xl font-semibold text-sm hover:bg-orange-600">
                    + Create First Listing
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {listings.map(product => (
                    <div key={product._id} className="bg-white border border-stone-200 rounded-2xl p-4 flex items-center gap-4 hover:border-orange-200 transition-colors">
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-stone-100 shrink-0">
                        {product.images?.[0]
                          ? <img src={product.images[0]} alt={product.title} className="w-full h-full object-cover" />
                          : <div className="w-full h-full flex items-center justify-center text-stone-300 text-2xl">📦</div>
                        }
                      </div>
                      <div className="flex-1 min-w-0">
                        <Link to={`/product/${product._id}`} className="font-bold text-stone-900 hover:text-orange-600 line-clamp-1">
                          {product.title}
                        </Link>
                        <p className="text-sm text-stone-500">{product.category} · {product.condition}</p>
                        <p className="text-lg font-black text-orange-600">₹{product.price}</p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${statusColors[product.status]}`}>
                          {product.status.replace('_', ' ')}
                        </span>
                        <div className="flex gap-2">
                          <Link to={`/edit/${product._id}`} className="p-2 rounded-xl border border-stone-200 text-stone-500 hover:text-orange-600 hover:border-orange-200 transition-colors">
                            <Edit size={14} />
                          </Link>
                          <button onClick={() => handleDelete(product._id)} className="p-2 rounded-xl border border-stone-200 text-stone-500 hover:text-red-600 hover:border-red-200 transition-colors">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* My Purchases */}
          {activeTab === 'purchases' && (
            <div>
              {purchases.length === 0 ? (
                <div className="text-center py-20">
                  <div className="text-5xl mb-3">🛒</div>
                  <h3 className="font-bold text-stone-900 mb-1">No purchases yet</h3>
                  <p className="text-stone-500 text-sm">Browse the marketplace to find what you need!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {purchases.map(order => (
                    <div key={order._id} className="bg-white border border-stone-200 rounded-2xl p-5">
                      <div className="flex items-start gap-4">
                        <div className="w-16 h-16 rounded-xl overflow-hidden bg-stone-100 shrink-0">
                          {order.product?.images?.[0]
                            ? <img src={order.product.images[0]} alt="" className="w-full h-full object-cover" />
                            : <div className="w-full h-full flex items-center justify-center text-stone-300 text-2xl">📦</div>
                          }
                        </div>
                        <div className="flex-1">
                          <Link to={`/product/${order.product?._id}`} className="font-bold text-stone-900 hover:text-orange-600">
                            {order.product?.title}
                          </Link>
                          <p className="text-sm text-stone-500 mt-0.5">Seller: {order.seller?.name} · {order.seller?.branch}</p>
                          <div className="mt-2 bg-stone-50 rounded-xl p-3 text-sm space-y-1">
                            <div className="flex justify-between"><span className="text-stone-500">Item</span><span className="font-medium">₹{order.pricing?.itemPrice}</span></div>
                            <div className="flex justify-between"><span className="text-stone-500">Fee ({order.pricing?.commissionRate}%)</span><span className="text-stone-500">₹{order.pricing?.commissionAmount}</span></div>
                            <div className="flex justify-between border-t border-stone-200 pt-1"><span className="font-semibold">Total</span><span className="font-black text-orange-600">₹{order.pricing?.totalAmount}</span></div>
                          </div>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${statusColors[order.status]}`}>
                          {order.status.replace('_', ' ')}
                        </span>
                      </div>

                      {/* Actions */}
                      <div className="mt-4 flex flex-wrap gap-2">
                        {order.status === 'reserved' && !order.payment?.buyerMarkedPaid && (
                          <button
                            onClick={() => handleMarkPaid(order._id)}
                            disabled={actionLoading === order._id}
                            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 disabled:opacity-50"
                          >
                            <CheckCircle size={14} />
                            {actionLoading === order._id ? 'Processing...' : 'Mark as Paid'}
                          </button>
                        )}
                        {order.payment?.buyerMarkedPaid && !order.payment?.sellerConfirmedReceived && (
                          <div className="flex items-center gap-2 px-4 py-2 bg-yellow-50 border border-yellow-200 text-yellow-700 rounded-xl text-sm">
                            <Clock size={14} />
                            Waiting for seller to confirm...
                          </div>
                        )}
                        {order.status === 'completed' && !order.rating?.buyerRatedSeller && (
                          <button
                            onClick={() => setRatingModal(order)}
                            className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-white rounded-xl text-sm font-semibold hover:bg-amber-600"
                          >
                            <Star size={14} />
                            Rate Seller
                          </button>
                        )}
                        {order.chatRoomId && (
                          <Link
                            to={`/chat/${order.chatRoomId}`}
                            className="flex items-center gap-2 px-4 py-2 bg-stone-100 text-stone-700 rounded-xl text-sm font-medium hover:bg-stone-200"
                          >
                            Open Chat
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* My Sales */}
          {activeTab === 'sales' && (
            <div>
              {sales.length === 0 ? (
                <div className="text-center py-20">
                  <div className="text-5xl mb-3">💰</div>
                  <h3 className="font-bold text-stone-900 mb-1">No sales yet</h3>
                  <p className="text-stone-500 text-sm">When buyers express interest, orders will appear here.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {sales.map(order => (
                    <div key={order._id} className="bg-white border border-stone-200 rounded-2xl p-5">
                      <div className="flex items-start gap-4">
                        <div className="w-16 h-16 rounded-xl overflow-hidden bg-stone-100 shrink-0">
                          {order.product?.images?.[0]
                            ? <img src={order.product.images[0]} alt="" className="w-full h-full object-cover" />
                            : <div className="w-full h-full flex items-center justify-center text-stone-300 text-2xl">📦</div>
                          }
                        </div>
                        <div className="flex-1">
                          <p className="font-bold text-stone-900">{order.product?.title}</p>
                          <p className="text-sm text-stone-500 mt-0.5">Buyer: {order.buyer?.name} · {order.buyer?.branch}</p>
                          <p className="text-lg font-black text-orange-600 mt-1">₹{order.pricing?.totalAmount}</p>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${statusColors[order.status]}`}>
                          {order.status.replace('_', ' ')}
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        {order.payment?.buyerMarkedPaid && !order.payment?.sellerConfirmedReceived && (
                          <button
                            onClick={() => handleConfirmPayment(order._id)}
                            disabled={actionLoading === order._id}
                            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 disabled:opacity-50"
                          >
                            <CheckCircle size={14} />
                            {actionLoading === order._id ? 'Confirming...' : 'Confirm Payment Received'}
                          </button>
                        )}
                        {order.status === 'completed' && !order.rating?.sellerRatedBuyer && (
                          <button
                            onClick={() => setRatingModal({ ...order, ratingAs: 'seller' })}
                            className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-white rounded-xl text-sm font-semibold hover:bg-amber-600"
                          >
                            <Star size={14} />
                            Rate Buyer
                          </button>
                        )}
                        {order.chatRoomId && (
                          <Link to={`/chat/${order.chatRoomId}`} className="flex items-center gap-2 px-4 py-2 bg-stone-100 text-stone-700 rounded-xl text-sm font-medium hover:bg-stone-200">
                            Open Chat
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Rating modal */}
      {ratingModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm animate-slide-up">
            <h3 className="text-xl font-bold text-stone-900 mb-4">Rate Your Experience</h3>
            <div className="flex justify-center gap-2 mb-4">
              {[1, 2, 3, 4, 5].map(s => (
                <button key={s} onClick={() => setRating(s)}
                  className={`text-3xl transition-transform hover:scale-110 ${s <= rating ? 'text-amber-400' : 'text-stone-200'}`}>
                  ★
                </button>
              ))}
            </div>
            <textarea
              value={review}
              onChange={e => setReview(e.target.value)}
              placeholder="Leave a review (optional)..."
              rows={3}
              className="w-full px-4 py-3 rounded-xl border border-stone-200 text-sm outline-none focus:border-orange-400 resize-none mb-4"
            />
            <div className="flex gap-3">
              <button onClick={handleRating} className="flex-1 py-3 bg-amber-500 text-white rounded-xl font-bold hover:bg-amber-600">
                Submit Rating
              </button>
              <button onClick={() => setRatingModal(null)} className="flex-1 py-3 bg-stone-100 text-stone-700 rounded-xl font-medium hover:bg-stone-200">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
