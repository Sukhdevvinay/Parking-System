import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
    const { user } = useAuth();
    const socketRef = useRef(null);
    const [connected, setConnected] = useState(false);

    useEffect(() => {
        if (!user) return;
        const token = localStorage.getItem('parkease_token');
        const socket = io('http://localhost:5000', { auth: { token } });
        socketRef.current = socket;

        socket.on('connect', () => setConnected(true));
        socket.on('disconnect', () => setConnected(false));

        return () => socket.disconnect();
    }, [user]);

    const watchLot = (lotId) => socketRef.current?.emit('watch:lot', lotId);
    const unwatchLot = (lotId) => socketRef.current?.emit('unwatch:lot', lotId);
    const on = (event, cb) => socketRef.current?.on(event, cb);
    const off = (event, cb) => socketRef.current?.off(event, cb);

    return (
        <SocketContext.Provider value={{ socket: socketRef.current, connected, watchLot, unwatchLot, on, off }}>
            {children}
        </SocketContext.Provider>
    );
};

export const useSocket = () => useContext(SocketContext);
