import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Star, Eye, Tag } from 'lucide-react';

const conditionColors = {
  'Like New': 'bg-emerald-100 text-emerald-700',
  'Good': 'bg-blue-100 text-blue-700',
  'Fair': 'bg-yellow-100 text-yellow-700',
  'Worn': 'bg-red-100 text-red-700',
};

const statusColors = {
  'available': 'bg-green-100 text-green-700',
  'reserved': 'bg-orange-100 text-orange-700',
  'payment_pending': 'bg-yellow-100 text-yellow-700',
  'completed': 'bg-stone-100 text-stone-600',
};

export default function ProductCard({ product }) {
  const { _id, title, price, condition, category, images, seller, status, views, commission } = product;

  return (
    <Link
      to={`/product/${_id}`}
      className="group bg-white rounded-2xl overflow-hidden border border-stone-200 hover:border-orange-200 hover:shadow-lg transition-all duration-200 animate-slide-up"
    >
      {/* Image */}
      <div className="aspect-[4/3] bg-stone-100 overflow-hidden relative">
        {images?.[0] ? (
          <img
            src={images[0]}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Tag size={40} className="text-stone-300" />
          </div>
        )}
        {/* Status badge */}
        {status !== 'available' && (
          <div className={`absolute top-2 left-2 px-2 py-1 rounded-full text-xs font-semibold ${statusColors[status]}`}>
            {status === 'payment_pending' ? 'Pending' : status.charAt(0).toUpperCase() + status.slice(1)}
          </div>
        )}
        {/* Condition badge */}
        <div className={`absolute top-2 right-2 px-2 py-1 rounded-full text-xs font-semibold ${conditionColors[condition] || 'bg-stone-100 text-stone-600'}`}>
          {condition}
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <p className="text-xs text-orange-500 font-semibold uppercase tracking-wide mb-1">{category}</p>
        <h3 className="font-bold text-stone-900 leading-tight mb-2 line-clamp-2 group-hover:text-orange-600 transition-colors">
          {title}
        </h3>

        {/* Price */}
        <div className="flex items-baseline gap-1 mb-3">
          <span className="text-2xl font-black text-stone-900">₹{price}</span>
          {commission?.amount > 0 && (
            <span className="text-xs text-stone-400 line-through">₹{commission.totalWithCommission}</span>
          )}
        </div>

        {/* Seller info */}
        <div className="flex items-center justify-between pt-3 border-t border-stone-100">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-gradient-to-br from-orange-400 to-orange-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
              {seller?.name?.[0]?.toUpperCase()}
            </div>
            <div>
              <p className="text-xs font-semibold text-stone-700 leading-none">{seller?.name?.split(' ')[0]}</p>
              <p className="text-xs text-stone-400">{seller?.branch}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-stone-400">
            {seller?.rating?.count > 0 && (
              <span className="flex items-center gap-0.5 text-xs">
                <Star size={11} className="fill-amber-400 text-amber-400" />
                {seller.rating.average}
              </span>
            )}
            <span className="flex items-center gap-0.5 text-xs">
              <Eye size={11} />
              {views || 0}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
