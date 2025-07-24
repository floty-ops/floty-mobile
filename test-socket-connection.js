const io = require('socket.io-client');

// Test socket connection
async function testSocketConnection() {
  console.log('🔌 Testing Socket Connection...');
  
  // Replace with your actual socket URL
  const socketUrl = 'http://localhost:3006';
  const token = 'your_test_token_here'; // Replace with actual token
  
  try {
    const socket = io(`${socketUrl}/socket`, {
      auth: {
        token: token
      },
      transports: ['websocket', 'polling'],
      timeout: 20000,
      forceNew: true
    });

    // Connection events
    socket.on('connect', () => {
      console.log('✅ Socket connected:', socket.id);
    });

    socket.on('disconnect', (reason) => {
      console.log('❌ Socket disconnected:', reason);
    });

    socket.on('connect_error', (error) => {
      console.log('❌ Connection error:', error.message);
    });

    socket.on('auth_error', (data) => {
      console.log('❌ Authentication error:', data.message);
    });

    // Live tracking events
    socket.on('updateCursor', (data) => {
      console.log('📍 Live tracking update received:', {
        vehicleId: data.vehicleId,
        licensePlate: data.licensePlate,
        speed: data.speed,
        coordinates: data.coordinates,
        timestamp: new Date(data.ts).toLocaleString()
      });
    });

    socket.on('vehicleStatusUpdate', (data) => {
      console.log('🚗 Vehicle status update:', data);
    });

    socket.on('heartbeat', (data) => {
      console.log('💓 Heartbeat received:', data);
    });

    socket.on('alertNotification', (data) => {
      console.log('🚨 Alert notification:', data);
    });

    socket.on('ruleViolation', (data) => {
      console.log('⚠️ Rule violation:', data);
    });

    // Test subscription
    setTimeout(() => {
      if (socket.connected) {
        console.log('📡 Testing client subscription...');
        socket.emit('subscribe', { channel: 'client:3' });
        
        socket.on('subscribed', (data) => {
          console.log('✅ Subscribed to channel:', data.channel);
        });
      }
    }, 2000);

    // Test heartbeat
    setTimeout(() => {
      if (socket.connected) {
        console.log('💓 Sending heartbeat...');
        socket.emit('heartbeat', { timestamp: Date.now() });
      }
    }, 5000);

    // Keep connection alive for testing
    setTimeout(() => {
      console.log('🔄 Test completed. Disconnecting...');
      socket.disconnect();
      process.exit(0);
    }, 10000);

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

// Run test
testSocketConnection(); 