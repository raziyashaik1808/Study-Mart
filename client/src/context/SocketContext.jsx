import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { token, isAuthenticated } = useAuth();
  const socketRef = useRef(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!isAuthenticated || !token) return;

    const SOCKET_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

    socketRef.current = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    const socket = socketRef.current;

    socket.on('connect', () => console.log('✅ Socket connected'));
    socket.on('connect_error', (err) => console.error('❌ Socket error:', err.message));

    socket.on('users:online', ({ onlineUsers }) => setOnlineUsers(onlineUsers));
    socket.on('user:online', ({ userId }) => setOnlineUsers(prev => [...new Set([...prev, userId])]));
    socket.on('user:offline', ({ userId }) => setOnlineUsers(prev => prev.filter(id => id !== userId)));

    socket.on('notification:new', (notif) => {
      setNotifications(prev => [notif, ...prev]);
    });

    return () => {
      socket.disconnect();
    };
  }, [isAuthenticated, token]);

  const joinRoom = (roomId) => socketRef.current?.emit('room:join', { roomId });
  const leaveRoom = (roomId) => socketRef.current?.emit('room:leave', { roomId });

  const sendMessage = (data) => socketRef.current?.emit('message:send', data);
  const startTyping = (roomId) => socketRef.current?.emit('typing:start', { roomId });
  const stopTyping = (roomId) => socketRef.current?.emit('typing:stop', { roomId });
  const proposeMeeting = (data) => socketRef.current?.emit('meeting:propose', data);

  const onMessage = (cb) => {
    socketRef.current?.on('message:receive', cb);
    return () => socketRef.current?.off('message:receive', cb);
  };

  const onTyping = (startCb, stopCb) => {
    socketRef.current?.on('typing:start', startCb);
    socketRef.current?.on('typing:stop', stopCb);
    return () => {
      socketRef.current?.off('typing:start', startCb);
      socketRef.current?.off('typing:stop', stopCb);
    };
  };

  const clearNotifications = () => setNotifications([]);

  const isUserOnline = (userId) => onlineUsers.includes(userId?.toString());

  return (
    <SocketContext.Provider value={{
      socket: socketRef.current,
      onlineUsers,
      notifications,
      joinRoom,
      leaveRoom,
      sendMessage,
      startTyping,
      stopTyping,
      proposeMeeting,
      onMessage,
      onTyping,
      isUserOnline,
      clearNotifications,
    }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
