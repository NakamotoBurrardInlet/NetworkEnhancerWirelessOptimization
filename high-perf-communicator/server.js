/* server.js */
const cluster = require('cluster');
const os = require('os');
const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');

// CONFIGURATION
const PORT = 3111;
const numCPUs = os.cpus().length;

if (cluster.isPrimary) {
    // --- MASTER PROCESS (THE STABLE CORE) ---
    // The Master handles the Website and the WebSocket connection.
    // It aggregates data from workers so the client NEVER disconnects.

    const app = express();
    const server = http.createServer(app);
    const io = new Server(server, {
        cors: { origin: "*" },
        pingInterval: 2000, // Keep connection alive aggressively
        pingTimeout: 5000
    });

    app.use(express.static(path.join(__dirname, 'public')));

    console.log(`[SYSTEM] MASTER ${process.pid} INITIALIZED.`);
    console.log(`[NETWORK] Binding to Port ${PORT} with ${numCPUs} Optimization Workers.`);

    // 1. Fork Workers
    for (let i = 0; i < numCPUs; i++) {
        const worker = cluster.fork();
        
        // Listen for messages from workers (Computational Pulses)
        worker.on('message', (msg) => {
            // Broadcast the worker's data to the web frontend immediately
            io.emit('network-pulse', msg);
        });
    }

    // 2. Handle Worker Death (Auto-Respawn without killing Master)
    cluster.on('exit', (worker, code, signal) => {
        console.log(`[SYSTEM] Worker ${worker.process.pid} disconnected. Re-engaging circuitry...`);
        const newWorker = cluster.fork();
        newWorker.on('message', (msg) => io.emit('network-pulse', msg));
    });

    // 3. Socket Connection Logic (The Live Link)
    io.on('connection', (socket) => {
        console.log(`[CONNECTION] Client Linked: ${socket.id}`);
        socket.emit('system-status', { status: 'ONLINE', cores: numCPUs });
        
        // Send a specialized handshake
        socket.emit('handshake', { 
            msg: 'private network', 
            signal: 'SECURE', 
            timestamp: Date.now() 
        });

        socket.on('disconnect', () => {
            console.log(`[CONNECTION] Client Lost: ${socket.id}`);
        });
    });

    // 4. Start the Server (Only Master Listens)
    server.listen(PORT, () => {
        console.log(`\n[LEGENDARY NETWORK] Node Communicator Active on http://localhost:${PORT}`);
        console.log(`[STATUS] Awaiting Signal Input/Output...\n`);
    });

} else {
    // --- WORKER PROCESS (THE TRANSISTOR MUSCLE) ---
    // These run pure computation and simulate network traffic handling.
    // They do NOT listen on ports (preventing EADDRINUSE).
    
    // Simulate complex network optimization
    setInterval(() => {
        const timestamp = Date.now();
        
        // 1. Generate "Wireless Signal" Data
        const signalStrength = Math.floor(Math.random() * (100 - 85) + 85); // High quality signal
        const latency = (Math.random() * 2).toFixed(3); // Ultra low latency
        
        // 2. Optimization Logic (Simulated CPU load)
        const packetType = Math.random() > 0.5 ? 'INBOUND_ACK' : 'OUTBOUND_SYN';
        const memoryUsage = process.memoryUsage().rss / 1024 / 1024;
        
        // 3. Send Pulse to Master
        if (process.send) {
            process.send({
                type: 'PULSE',
                workerId: process.pid,
                signal: signalStrength,
                latency: latency + 'ms',
                packet: packetType,
                throughput: (Math.random() * 1000).toFixed(0) + ' MB/s',
                memory: memoryUsage.toFixed(2)
            });
        }
    }, 100 + (Math.random() * 500)); // Varied frequency per worker for "Live" feel
}