import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Send, ArrowLeft, Circle, MapPin, Clock, CheckCheck } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export default function ChatPage() {
  const { roomId } = useParams();
  const { user } = useAuth();
  const { joinRoom, leaveRoom, sendMessage, onMessage, onTyping, startTyping, stopTyping, isUserOnline } = useSocket();
  const navigate = useNavigate();

  const [rooms, setRooms] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [typingUser, setTypingUser] = useState('');
  const [loading, setLoading] = useState(false);
  const [roomInfo, setRoomInfo] = useState(null);
  const [showMeetingForm, setShowMeetingForm] = useState(false);
  const [meeting, setMeeting] = useState({ place: '', time: '' });
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Fetch chat rooms list
  useEffect(() => {
    api.get('/chat/rooms').then(res => setRooms(res.data.rooms)).catch(() => {});
  }, []);

  // When roomId changes, load messages and join socket room
  useEffect(() => {
    if (!roomId) return;
    setLoading(true);
    api.get(`/chat/${roomId}`)
      .then(res => {
        setMessages(res.data.messages);
        // Extract room info from first message
        const first = res.data.messages[0];
        if (first) {
          const other = first.sender._id === user._id || first.sender._id?.toString() === user._id?.toString()
            ? first.receiver
            : first.sender;
          setRoomInfo({ other, product: first.product });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    joinRoom(roomId);

    return () => leaveRoom(roomId);
  }, [roomId]);

  // Listen for incoming messages
  useEffect(() => {
    const cleanup = onMessage((msg) => {
      if (msg.roomId === roomId) {
        setMessages(prev => {
          if (prev.some(m => m._id === msg._id)) return prev;
          return [...prev, msg];
        });
      }
    });
    return cleanup;
  }, [roomId, onMessage]);

  // Typing indicators
  useEffect(() => {
    const cleanup = onTyping(
      ({ name }) => setTypingUser(name),
      () => setTypingUser('')
    );
    return cleanup;
  }, [onTyping]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || !roomId) return;

    const parts = roomId.split('_');
    const receiverId = parts.find(p => p !== user._id?.toString() && p.length === 24);
    const productId = parts[parts.length - 1];

    // Send via socket
    sendMessage({
      roomId,
      receiverId,
      productId,
      content: input.trim(),
    });

    setInput('');
    stopTyping(roomId);
  };

  const handleInputChange = (e) => {
    setInput(e.target.value);
    startTyping(roomId);
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => stopTyping(roomId), 1500);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleMeetingPropose = async () => {
    if (!meeting.place || !meeting.time) return;
    const parts = roomId.split('_');
    const receiverId = parts.find(p => p !== user._id?.toString() && p.length === 24);
    const productId = parts[parts.length - 1];

    sendMessage({
      roomId,
      receiverId,
      productId,
      content: `📍 Meeting Proposal\nPlace: ${meeting.place}\nTime: ${meeting.time}`,
      type: 'meeting_proposal',
      meetingData: { place: meeting.place, time: meeting.time },
    });

    setShowMeetingForm(false);
    setMeeting({ place: '', time: '' });
  };

  const formatTime = (date) => {
    try { return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } catch { return ''; }
  };

  const isOwnMessage = (msg) =>
    msg.sender?._id?.toString() === user._id?.toString() || msg.sender?.toString() === user._id?.toString();

  if (!roomId) {
    // Show chat rooms list
    return (
      <div>
        <h1 className="text-2xl font-black text-stone-900 mb-5">My Chats</h1>
        {rooms.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-5xl mb-3">💬</div>
            <h3 className="font-bold text-stone-900 mb-1">No chats yet</h3>
            <p className="text-stone-500 text-sm">When you express interest in an item, a chat will open here.</p>
            <Link to="/marketplace" className="mt-4 inline-block text-orange-500 font-medium hover:text-orange-600">
              Browse Items →
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {rooms.map((room) => {
              const msg = room.lastMessage;
              const other = msg.sender?._id?.toString() === user._id?.toString() ? msg.receiver : msg.sender;
              const online = isUserOnline(other?._id);
              return (
                <button
                  key={room._id}
                  onClick={() => navigate(`/chat/${room._id}`)}
                  className="w-full flex items-center gap-4 bg-white border border-stone-200 hover:border-orange-200 rounded-2xl p-4 text-left transition-all hover:shadow-sm"
                >
                  <div className="relative">
                    <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-orange-600 rounded-full flex items-center justify-center text-white font-bold">
                      {other?.name?.[0]?.toUpperCase() || '?'}
                    </div>
                    {online && <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 rounded-full border-2 border-white" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-stone-900 text-sm">{other?.name}</p>
                      <p className="text-xs text-stone-400">{formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true })}</p>
                    </div>
                    {msg.product && <p className="text-xs text-orange-500 font-medium">📦 {msg.product.title}</p>}
                    <p className="text-sm text-stone-500 truncate">{msg.content}</p>
                  </div>
                  {room.unreadCount > 0 && (
                    <span className="w-5 h-5 bg-orange-500 text-white text-xs font-bold rounded-full flex items-center justify-center shrink-0">
                      {room.unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Extract other user from room ID parts
  const parts = roomId.split('_');
  const productId = parts[parts.length - 1];

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Header */}
      <div className="flex items-center gap-4 bg-white border-b border-stone-200 px-4 py-3 rounded-t-2xl">
        <button onClick={() => navigate('/chat')} className="text-stone-500 hover:text-stone-900">
          <ArrowLeft size={20} />
        </button>
        {roomInfo?.other && (
          <div className="flex items-center gap-3 flex-1">
            <div className="relative">
              <div className="w-10 h-10 bg-gradient-to-br from-orange-400 to-orange-600 rounded-full flex items-center justify-center text-white font-bold">
                {roomInfo.other.name?.[0]?.toUpperCase() || '?'}
              </div>
              {isUserOnline(roomInfo.other._id) && (
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-400 rounded-full border-2 border-white" />
              )}
            </div>
            <div>
              <p className="font-bold text-stone-900 text-sm">{roomInfo.other.name}</p>
              <p className="text-xs text-stone-400">
                {isUserOnline(roomInfo.other._id) ? (
                  <span className="text-green-500 font-medium">Online</span>
                ) : (
                  `${roomInfo.other.branch} • Year ${roomInfo.other.year}`
                )}
              </p>
            </div>
          </div>
        )}
        {productId && (
          <Link to={`/product/${productId}`} className="text-xs text-orange-500 hover:text-orange-600 font-medium shrink-0">
            View Item →
          </Link>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto bg-stone-50 p-4 space-y-3">
        {loading ? (
          <div className="text-center py-8 text-stone-400 text-sm">Loading messages...</div>
        ) : messages.length === 0 ? (
          <div className="text-center py-8 text-stone-400 text-sm">
            <p>No messages yet.</p>
            <p>Start the conversation! 👋</p>
          </div>
        ) : (
          messages.map((msg) => {
            const own = isOwnMessage(msg);
            if (msg.type === 'meeting_proposal') {
              return (
                <div key={msg._id} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
                  <div className="max-w-xs bg-amber-50 border border-amber-200 rounded-2xl p-4 chat-bubble">
                    <div className="flex items-center gap-2 mb-2">
                      <MapPin size={14} className="text-amber-600" />
                      <span className="text-xs font-bold text-amber-700">Meeting Proposal</span>
                    </div>
                    <p className="text-sm font-semibold text-stone-800">📍 {msg.meetingData?.place}</p>
                    <p className="text-sm text-stone-600">🕐 {msg.meetingData?.time}</p>
                    <p className="text-xs text-stone-400 mt-2">{formatTime(msg.createdAt)}</p>
                  </div>
                </div>
              );
            }
            return (
              <div key={msg._id} className={`flex ${own ? 'justify-end' : 'justify-start'} chat-bubble`}>
                <div className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl ${
                  own
                    ? 'bg-orange-500 text-white rounded-br-md'
                    : 'bg-white border border-stone-200 text-stone-900 rounded-bl-md'
                }`}>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                  <div className={`flex items-center gap-1 mt-1 ${own ? 'justify-end' : 'justify-start'}`}>
                    <p className={`text-xs ${own ? 'text-orange-200' : 'text-stone-400'}`}>{formatTime(msg.createdAt)}</p>
                    {own && msg.isRead && <CheckCheck size={12} className="text-orange-200" />}
                  </div>
                </div>
              </div>
            );
          })
        )}
        {typingUser && (
          <div className="flex items-center gap-2 text-stone-400 text-sm">
            <div className="flex gap-1">
              <span className="w-2 h-2 bg-stone-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-2 h-2 bg-stone-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-2 h-2 bg-stone-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
            <span className="text-xs">{typingUser} is typing...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Meeting form */}
      {showMeetingForm && (
        <div className="bg-amber-50 border-t border-amber-200 p-4 animate-slide-up">
          <p className="text-sm font-semibold text-amber-800 mb-3">📍 Propose a Meeting on Campus</p>
          <div className="grid grid-cols-2 gap-2 mb-3">
            <input
              placeholder="Place (e.g. Library)"
              value={meeting.place}
              onChange={e => setMeeting(m => ({ ...m, place: e.target.value }))}
              className="px-3 py-2 rounded-xl border border-amber-200 text-sm outline-none focus:border-amber-400"
            />
            <input
              placeholder="Time (e.g. Mon 2pm)"
              value={meeting.time}
              onChange={e => setMeeting(m => ({ ...m, time: e.target.value }))}
              className="px-3 py-2 rounded-xl border border-amber-200 text-sm outline-none focus:border-amber-400"
            />
          </div>
          <div className="flex gap-2">
            <button onClick={handleMeetingPropose} className="px-4 py-2 bg-amber-600 text-white rounded-xl text-sm font-semibold hover:bg-amber-700">
              Send Proposal
            </button>
            <button onClick={() => setShowMeetingForm(false)} className="px-4 py-2 bg-stone-100 text-stone-600 rounded-xl text-sm font-medium hover:bg-stone-200">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Input area */}
      <div className="bg-white border-t border-stone-200 p-3 flex items-end gap-2">
        <button
          onClick={() => setShowMeetingForm(!showMeetingForm)}
          title="Propose meeting"
          className="p-2.5 rounded-xl border border-stone-200 text-stone-500 hover:text-amber-600 hover:border-amber-200 transition-colors shrink-0"
        >
          <MapPin size={18} />
        </button>
        <textarea
          value={input}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          rows={1}
          className="flex-1 px-4 py-2.5 rounded-xl border border-stone-200 focus:border-orange-400 focus:ring-2 focus:ring-orange-100 outline-none text-sm resize-none"
          style={{ maxHeight: '120px', overflowY: 'auto' }}
        />
        <button
          onClick={handleSend}
          disabled={!input.trim()}
          className="p-2.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-40 text-white rounded-xl transition-colors shrink-0"
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}
