import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { CheckCircle, Clock, MessageCircle, MapPin, Shield, ArrowLeft } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const STATUS_STEPS = ['pending', 'reserved', 'payment_pending', 'completed'];

export default function OrderDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');

  useEffect(() => {
    api.get(`/orders/${id}`).then(res => setOrder(res.data.order)).finally(() => setLoading(false));
  }, [id]);

  const handleAction = async (endpoint) => {
    setActionLoading(endpoint);
    try {
      const res = await api.post(`/orders/${id}/${endpoint}`);
      setOrder(res.data.order);
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed');
    } finally {
      setActionLoading('');
    }
  };

  if (loading) return <div className="text-center py-10 text-stone-400">Loading...</div>;
  if (!order) return <div className="text-center py-10"><p className="text-stone-500">Order not found.</p></div>;

  const isBuyer = order.buyer?._id?.toString() === user._id?.toString();
  const isSeller = order.seller?._id?.toString() === user._id?.toString();
  const stepIdx = STATUS_STEPS.indexOf(order.status);

  return (
    <div className="max-w-2xl mx-auto">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-stone-500 hover:text-stone-900 mb-5 text-sm font-medium">
        <ArrowLeft size={16} /> Back
      </button>

      <h1 className="text-2xl font-black text-stone-900 mb-6">Order Details</h1>

      {/* Progress */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 mb-5">
        <div className="flex items-center justify-between relative">
          <div className="absolute top-4 left-0 right-0 h-0.5 bg-stone-200 mx-8" />
          <div className="absolute top-4 left-0 h-0.5 bg-orange-400 mx-8 transition-all"
            style={{ width: `${Math.max(0, (stepIdx / (STATUS_STEPS.length - 1)) * 100 - 5)}%` }} />
          {STATUS_STEPS.map((step, i) => (
            <div key={step} className="flex flex-col items-center gap-1 z-10">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                i <= stepIdx ? 'bg-orange-500 text-white' : 'bg-stone-100 text-stone-400'
              }`}>
                {i < stepIdx ? <CheckCircle size={16} /> : <span className="text-xs font-bold">{i + 1}</span>}
              </div>
              <span className="text-xs text-stone-500 capitalize whitespace-nowrap">{step.replace('_', ' ')}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Product */}
      {order.product && (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 mb-4 flex gap-4">
          <div className="w-20 h-20 rounded-xl overflow-hidden bg-stone-100 shrink-0">
            {order.product.images?.[0]
              ? <img src={order.product.images[0]} alt="" className="w-full h-full object-cover" />
              : <div className="w-full h-full flex items-center justify-center text-stone-300 text-2xl">📦</div>
            }
          </div>
          <div>
            <Link to={`/product/${order.product._id}`} className="font-bold text-stone-900 hover:text-orange-600">
              {order.product.title}
            </Link>
            <p className="text-sm text-stone-500 mt-0.5">{order.product.category} · {order.product.condition}</p>
          </div>
        </div>
      )}

      {/* Pricing */}
      <div className="bg-orange-50 border border-orange-100 rounded-2xl p-4 mb-4">
        <h3 className="font-bold text-stone-900 mb-3">Payment Breakdown</h3>
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between"><span className="text-stone-600">Item Price</span><span className="font-medium">₹{order.pricing?.itemPrice}</span></div>
          <div className="flex justify-between"><span className="text-stone-500">Fee ({order.pricing?.commissionRate}%)</span><span className="text-stone-500">₹{order.pricing?.commissionAmount}</span></div>
          <div className="border-t border-orange-200 pt-1.5 flex justify-between"><span className="font-bold">Total</span><span className="font-black text-orange-600 text-lg">₹{order.pricing?.totalAmount}</span></div>
        </div>
        <p className="text-xs text-stone-400 mt-2">💡 Pay offline (cash/UPI) when you meet on campus</p>
      </div>

      {/* Meeting details */}
      {order.meetingDetails?.place && (
        <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 mb-4">
          <div className="flex items-center gap-2 mb-2">
            <MapPin size={16} className="text-amber-600" />
            <h3 className="font-bold text-stone-900">Meeting Details</h3>
          </div>
          <p className="text-sm"><span className="font-medium">Place:</span> {order.meetingDetails.place}</p>
          <p className="text-sm"><span className="font-medium">Time:</span> {order.meetingDetails.time}</p>
        </div>
      )}

      {/* Actions */}
      <div className="space-y-3">
        {/* Chat */}
        {order.chatRoomId && (
          <Link to={`/chat/${order.chatRoomId}`}
            className="w-full flex items-center justify-center gap-2 py-3 bg-stone-900 text-white rounded-xl font-bold hover:bg-stone-800 transition-colors">
            <MessageCircle size={16} /> Open Chat
          </Link>
        )}

        {/* Buyer: Mark paid */}
        {isBuyer && order.status === 'reserved' && !order.payment?.buyerMarkedPaid && (
          <button onClick={() => handleAction('mark-paid')} disabled={!!actionLoading}
            className="w-full flex items-center justify-center gap-2 py-3 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 disabled:opacity-50">
            <CheckCircle size={16} />
            {actionLoading === 'mark-paid' ? 'Processing...' : '✅ Mark as Paid'}
          </button>
        )}

        {/* Waiting */}
        {isBuyer && order.payment?.buyerMarkedPaid && !order.payment?.sellerConfirmedReceived && (
          <div className="w-full flex items-center justify-center gap-2 py-3 bg-yellow-50 border border-yellow-200 text-yellow-700 rounded-xl font-medium text-sm">
            <Clock size={16} /> Waiting for seller to confirm payment...
          </div>
        )}

        {/* Seller: Confirm payment */}
        {isSeller && order.payment?.buyerMarkedPaid && !order.payment?.sellerConfirmedReceived && (
          <button onClick={() => handleAction('confirm-payment')} disabled={!!actionLoading}
            className="w-full flex items-center justify-center gap-2 py-3 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 disabled:opacity-50">
            <CheckCircle size={16} />
            {actionLoading === 'confirm-payment' ? 'Confirming...' : '💰 Confirm Payment Received'}
          </button>
        )}

        {order.status === 'completed' && (
          <div className="w-full flex items-center justify-center gap-2 py-3 bg-green-50 border border-green-200 text-green-700 rounded-xl font-bold">
            🎉 Transaction Completed!
          </div>
        )}
      </div>
    </div>
  );
}
