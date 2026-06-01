const WebSocket = require('ws');

const MESSAGE_TYPES = {
  CHAIN: 'CHAIN',
  TRANSACTION: 'TRANSACTION'
};

/** @see tests/network/p2p.test.js */
class P2PServer {
  constructor(blockchain, port) {
    this.blockchain = blockchain;
    this.port = port;
    this.sockets = [];
    this.server = null;
  }

  listen() {
    this.server = new WebSocket.Server({ port: this.port });
    this.server.on('connection', socket => this.connectSocket(socket));
    console.log(`Listening for P2P connections on: ${this.port}`);
    return this;
  }

  connectSocket(socket) {
    this.sockets.push(socket);
    console.log('Socket connected');

    socket.on('message', message => this.handleMessage(socket, message));
    
    this.sendChain(socket);
  }

  connectToPeer(host, port) {
    const socket = new WebSocket(`ws://${host}:${port}`);
    socket.on('open', () => this.connectSocket(socket));
    socket.on('error', (err) => console.log('P2P connection error:', err.message));
  }

  handleMessage(socket, message) {
    try {
      const data = JSON.parse(message);
      switch (data.type) {
        case MESSAGE_TYPES.CHAIN:
          this.blockchain.replaceChain(data.chain);
          break;
        case MESSAGE_TYPES.TRANSACTION:
          try {
            this.blockchain.addTransaction(data.transaction);
          } catch (e) {
            console.log('Transaction validation failed:', e.message);
          }
          break;
      }
    } catch (e) {
      console.log('Error handling P2P message:', e.message);
    }
  }

  broadcast(data) {
    this.sockets.forEach(socket => {
        if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify(data));
        }
    });
  }

  broadcastTransaction(transaction) {
    this.broadcast({
      type: MESSAGE_TYPES.TRANSACTION,
      transaction: transaction
    });
  }

  broadcastChain() {
    this.broadcast({
      type: MESSAGE_TYPES.CHAIN,
      chain: this.blockchain.chain
    });
  }

  sendChain(socket) {
    socket.send(JSON.stringify({
      type: MESSAGE_TYPES.CHAIN,
      chain: this.blockchain.chain
    }));
  }
}

module.exports = { P2PServer };
