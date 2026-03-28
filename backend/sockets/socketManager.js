let io;

const init = (socketIO) => {
    io = socketIO;

    io.on('connection', (socket) => {
        const { userId, role } = socket;
        console.log(`🔌 Socket connected: ${userId} (${role})`);

        // Owner joins their private room
        if (role === 'host') socket.join(`owner:${userId}`);

        // Parker joins their private room
        if (role === 'parker') socket.join(`user:${userId}`);

        // Watch a parking lot for real-time slot updates
        socket.on('watch:lot', (lotId) => {
            socket.join(`lot:${lotId}`);
            console.log(`👁️  User ${userId} watching lot:${lotId}`);
        });

        socket.on('unwatch:lot', (lotId) => {
            socket.leave(`lot:${lotId}`);
        });

        socket.on('disconnect', () => {
            console.log(`🔌 Socket disconnected: ${userId}`);
        });
    });
};

const getIO = () => {
    if (!io) throw new Error('Socket.io not initialized');
    return io;
};

module.exports = { init, getIO };
