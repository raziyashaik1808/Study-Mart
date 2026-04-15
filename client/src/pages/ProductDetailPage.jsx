import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Star, Eye, MessageCircle, Phone, CheckCircle, Shield,
  AlertCircle, ChevronLeft, Edit, Trash2, Tag, Clock, User
} from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const conditionColor = { 'Like New': 'text-emerald-600 bg-emerald-50', 'Good': 'text-blue-600 bg-blue-50', 'Fair': 'text-yellow-600 bg-yellow-50', 'Worn': 'text-red-600 bg-red-50' };

export default function ProductDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');
  const [activeImage, setActiveImage] = useState(0);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const isSeller = product?.seller?._id === user?._id || product?.seller?._id?.toString() === user?._id?.toString();
  const isBuyer = product?.interestedBuyer?._id?.toString() === user?._id?.toString() || product?.interestedBuyer?.toString() === user?._id?.toString();
  const isInvolved = isSeller || isBuyer;

  useEffect(() => {
    fetchProduct();
  }, [id]);

  const fetchProduct = async () => {
    try {
      const res = await api.get(`/products/${id}`);
      setProduct(res.data.product);
      // Fetch existing order if buyer
      if (res.data.product.interestedBuyer) {
        try {
          const ordRes = await api.get('/orders/my-purchases');
          const found = ordRes.data.orders.find(o => o.product?._id === id);
          if (found) setOrder(found);
        } catch {}
      }
    } catch (err) {
      setError('Product not found');
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (action, endpoint) => {
    setActionLoading(action);
    setError('');
    setSuccess('');
    try {
      const res = await api.post(endpoint);
      setSuccess(res.data.message);
      if (res.data.order) setOrder(res.data.order);
      await fetchProduct();
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed');
    } finally {
      setActionLoading('');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this listing? This cannot be undone.')) return;
    try {
      await api.delete(`/products/${id}`);
      navigate('/dashboard');
    } catch (err) {
      setError('Failed to delete');
    }
  };

  const openChat = () => {
    if (order?.chatRoomId) {
      navigate(`/chat/${order.chatRoomId}`);
    } else if (product?.interestedBuyer) {
      const roomId = [user._id, product.seller._id || product.seller].sort().join('_') + '_' + id;
      navigate(`/chat/${roomId}`);
    }
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 bg-stone-100 rounded w-32" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="aspect-square bg-stone-100 rounded-2xl" />
          <div className="space-y-4">
            <div className="h-8 bg-stone-100 rounded w-3/4" />
            <div className="h-6 bg-stone-100 rounded w-1/3" />
            <div className="h-24 bg-stone-100 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) return (
    <div className="text-center py-20">
      <p className="text-stone-500">Product not found.</p>
      <Link to="/marketplace" className="text-orange-500 font-medium mt-2 inline-block">← Back to Marketplace</Link>
    </div>
  );

  const seller = product.seller;
  const phoneRevealed = product.phoneReveal?.revealed;
  const callVerified = product.callVerification?.verified;

  return (
    <div>
      {/* Back */}
      <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-stone-500 hover:text-stone-900 mb-5 text-sm font-medium">
        <ChevronLeft size={16} /> Back
      </button>

      {/* Alerts */}
      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 mb-4 text-sm">
          <AlertCircle size={15} /> {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 rounded-xl p-3 mb-4 text-sm">
          <CheckCircle size={15} /> {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Images */}
        <div>
          <div className="aspect-square rounded-2xl overflow-hidden bg-stone-100 border border-stone-200">
            {product.images?.[activeImage] ? (
              <img src={product.images[activeImage]} alt={product.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Tag size={64} className="text-stone-300" />
              </div>
            )}
          </div>
          {product.images?.length > 1 && (
            <div className="flex gap-2 mt-3">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImage(i)}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition-all ${i === activeImage ? 'border-orange-400' : 'border-transparent'}`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div>
          <div className="flex items-start justify-between gap-4 mb-2">
            <div>
              <p className="text-xs font-semibold text-orange-500 uppercase tracking-wide">{product.category}</p>
              <h1 className="text-2xl font-black text-stone-900 mt-1">{product.title}</h1>
            </div>
            {isSeller && (
              <div className="flex gap-2 shrink-0">
                <Link to={`/edit/${id}`} className="p-2 rounded-xl border border-stone-200 text-stone-500 hover:text-orange-600 hover:border-orange-200 transition-colors">
                  <Edit size={16} />
                </Link>
                <button onClick={handleDelete} className="p-2 rounded-xl border border-stone-200 text-stone-500 hover:text-red-600 hover:border-red-200 transition-colors">
                  <Trash2 size={16} />
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 mb-4">
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${conditionColor[product.condition] || 'bg-stone-100 text-stone-600'}`}>
              {product.condition}
            </span>
            <span className="flex items-center gap-1 text-xs text-stone-500">
              <Eye size={12} /> {product.views} views
            </span>
          </div>

          {/* Pricing breakdown */}
          <div className="bg-orange-50 border border-orange-100 rounded-2xl p-4 mb-5">
            <div className="space-y-1.5">
              <div className="flex justify-between text-sm">
                <span className="text-stone-600">Item Price</span>
                <span className="font-semibold">₹{product.price}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-stone-500">Platform Fee ({product.commission?.rate || 3}%)</span>
                <span className="text-stone-500">₹{product.commission?.amount || 0}</span>
              </div>
              <div className="border-t border-orange-200 pt-1.5 flex justify-between">
                <span className="font-bold text-stone-900">Total</span>
                <span className="font-black text-orange-600 text-lg">₹{product.commission?.totalWithCommission || product.price}</span>
              </div>
            </div>
            <p className="text-xs text-stone-400 mt-2">💡 Payment is done offline (cash/UPI) during meetup on campus</p>
          </div>

          {/* Description */}
          <div className="mb-5">
            <h3 className="text-sm font-semibold text-stone-700 mb-2">Description</h3>
            <p className="text-stone-600 text-sm leading-relaxed">{product.description}</p>
          </div>

          {/* Seller info */}
          <Link to={`/profile/${seller?._id}`} className="flex items-center gap-3 bg-stone-50 rounded-2xl p-4 mb-5 hover:bg-stone-100 transition-colors">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-orange-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
              {seller?.name?.[0]?.toUpperCase()}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <p className="font-bold text-stone-900">{seller?.name}</p>
                {seller?.isOnline && <span className="w-2 h-2 bg-green-400 rounded-full" title="Online" />}
              </div>
              <p className="text-sm text-stone-500">{seller?.branch} • Year {seller?.year}</p>
              {seller?.rating?.count > 0 && (
                <div className="flex items-center gap-1 mt-0.5">
                  {[1,2,3,4,5].map(s => (
                    <Star key={s} size={11} className={s <= Math.round(seller.rating.average) ? 'fill-amber-400 text-amber-400' : 'text-stone-200'} />
                  ))}
                  <span className="text-xs text-stone-400">({seller.rating.count})</span>
                </div>
              )}
            </div>
            <User size={16} className="text-stone-400" />
          </Link>

          {/* Action section */}
          {!isSeller && product.status === 'available' && !isBuyer && (
            <button
              onClick={() => handleAction('interest', `/products/${id}/interest`)}
              disabled={actionLoading === 'interest'}
              className="w-full py-3.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-bold rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2"
            >
              <MessageCircle size={18} />
              {actionLoading === 'interest' ? 'Processing...' : "I'm Interested — Start Chat"}
            </button>
          )}

          {/* After interest shown */}
          {isInvolved && (
            <div className="space-y-3">
              {/* Chat button */}
              <button
                onClick={openChat}
                className="w-full py-3 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                <MessageCircle size={16} />
                Open Chat
              </button>

              {/* Phone reveal section */}
              <div className={`rounded-2xl p-4 border ${phoneRevealed ? 'bg-green-50 border-green-200' : 'bg-stone-50 border-stone-200'}`}>
                <div className="flex items-center gap-2 mb-2">
                  <Phone size={16} className={phoneRevealed ? 'text-green-600' : 'text-stone-500'} />
                  <h4 className="font-semibold text-sm text-stone-900">Phone Number Exchange</h4>
                </div>
                {phoneRevealed ? (
                  <div>
                    <p className="text-sm text-green-700 font-medium mb-1">✅ Numbers revealed!</p>
                    {isBuyer && <p className="text-sm"><span className="font-semibold">Seller:</span> +91 {seller?.phone}</p>}
                    {isSeller && product.interestedBuyer && (
                      <p className="text-sm"><span className="font-semibold">Buyer's number</span> is now visible in chat.</p>
                    )}
                  </div>
                ) : (
                  <div>
                    <p className="text-sm text-stone-500 mb-3">Both parties must confirm to reveal phone numbers.</p>
                    <div className="flex gap-2 text-xs mb-3">
                      <span className={`px-2 py-1 rounded-full ${product.phoneReveal?.buyerConfirmed ? 'bg-green-100 text-green-700' : 'bg-stone-100 text-stone-500'}`}>
                        Buyer {product.phoneReveal?.buyerConfirmed ? '✓' : '?'}
                      </span>
                      <span className={`px-2 py-1 rounded-full ${product.phoneReveal?.sellerConfirmed ? 'bg-green-100 text-green-700' : 'bg-stone-100 text-stone-500'}`}>
                        Seller {product.phoneReveal?.sellerConfirmed ? '✓' : '?'}
                      </span>
                    </div>
                    {((isBuyer && !product.phoneReveal?.buyerConfirmed) || (isSeller && !product.phoneReveal?.sellerConfirmed)) && (
                      <button
                        onClick={() => handleAction('phone', `/products/${id}/reveal-phone`)}
                        disabled={actionLoading === 'phone'}
                        className="w-full py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50"
                      >
                        {actionLoading === 'phone' ? 'Confirming...' : 'Confirm to Reveal Phone'}
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Call verification */}
              {phoneRevealed && (
                <div className={`rounded-2xl p-4 border ${callVerified ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <Shield size={16} className={callVerified ? 'text-green-600' : 'text-amber-600'} />
                    <h4 className="font-semibold text-sm text-stone-900">Call Verification</h4>
                  </div>
                  {callVerified ? (
                    <p className="text-sm text-green-700 font-medium">✅ Call exchange verified! Item marked as Reserved.</p>
                  ) : (
                    <div>
                      <p className="text-sm text-amber-700 mb-3">After calling each other, confirm below to mark the item as reserved.</p>
                      <div className="flex gap-2 text-xs mb-3">
                        <span className={`px-2 py-1 rounded-full ${product.callVerification?.buyerConfirmed ? 'bg-green-100 text-green-700' : 'bg-stone-100 text-stone-500'}`}>
                          Buyer {product.callVerification?.buyerConfirmed ? '✓' : '?'}
                        </span>
                        <span className={`px-2 py-1 rounded-full ${product.callVerification?.sellerConfirmed ? 'bg-green-100 text-green-700' : 'bg-stone-100 text-stone-500'}`}>
                          Seller {product.callVerification?.sellerConfirmed ? '✓' : '?'}
                        </span>
                      </div>
                      {((isBuyer && !product.callVerification?.buyerConfirmed) || (isSeller && !product.callVerification?.sellerConfirmed)) && (
                        <button
                          onClick={() => handleAction('call', `/products/${id}/call-verified`)}
                          disabled={actionLoading === 'call'}
                          className="w-full py-2 bg-amber-600 text-white rounded-xl text-sm font-semibold hover:bg-amber-700 transition-colors disabled:opacity-50"
                        >
                          {actionLoading === 'call' ? 'Confirming...' : '📞 I Called & Confirmed'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Status badge for non-available */}
          {product.status !== 'available' && !isInvolved && (
            <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 text-center">
              <p className="font-semibold text-orange-700">
                {product.status === 'reserved' && '🔒 This item is reserved'}
                {product.status === 'completed' && '✅ This item has been sold'}
                {product.status === 'payment_pending' && '⏳ Payment in progress'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
