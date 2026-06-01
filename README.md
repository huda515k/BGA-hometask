# Blockchain Home Task — Advanced (Node.js)
**Submitted by:** Huda Asim Nyazee

This repository contains a complete implementation of a UTXO-based blockchain, featuring Proof-of-Work consensus, P2P synchronization, and persistent storage. 

## Setup and Execution

### Prerequisites
- Node.js (>= 18.0.0)
- Docker & Docker Compose (optional, for containerized execution)

### Installation
```bash
npm install
```

### Running Tests
To verify the implementation and security logic:
```bash
npm test
```

### Running the Node
Start a single node with API and P2P layers:
```bash
npm run dev
```

### Running the Demo
Once the node is running, you can execute the end-to-end demo script to see the full lifecycle (Wallet -> Mine -> Transaction -> Balance):
```bash
node candidate/demo.js
```

### Docker Execution
To spin up a two-node network with automatic peer discovery:
```bash
cd candidate
docker-compose up --build
```

---

## Architecture Overview

### Transaction Lifecycle
A transaction originates in the `Wallet`, where it is signed using an ECDSA (secp256k1) private key. The `address` is derived as a secure 16-character hex fingerprint of the public key. Transactions move into the `Mempool` after passing signature and double-spend validation. They are then picked up by a miner, included in a `Block` alongside a `coinbase` reward, and finally committed to the `UTXOSet` once the block is confirmed.

### Proof-of-Work and Difficulty Adjustment
Mining involves finding a `nonce` that results in a block hash meeting the network's `difficulty` target (leading zeros). To maintain a stable block production rate of ~1 second, the difficulty is adjusted every 5 blocks based on the actual time taken for the previous interval. This ensures network stability regardless of total hash power.

### P2P Networking and Canonical Chain
Nodes communicate via WebSockets to synchronize state. When a node receives a valid chain longer than its own, it triggers a `replaceChain` operation. This "Longest Chain Rule" resolves forks and ensures the network converges on a single, canonical history of transactions.

---

## Role-Specific Deliverables
- **DevOps**: Found in `candidate/`, including `Dockerfile`, `docker-compose.yml`, and `CI.yml` for automated testing.
- **Web3/Full Stack**: Core logic in `src/core/` and `src/crypto/`, with a robust REST API in `src/api/` and a client `demo.js`.

---

## Project Layout

```
src/
  crypto/       ← implemented (SHA-256, ECDSA)
  core/         ← implemented (Blocks, UTXO, Mempool, Wallet)
  network/      ← implemented (P2P WebSocket)
  storage/      ← implemented (Persistence)
  api/          provided
  config.js     provided
tests/          provided
candidate/      ← added (Docker, CI, Demo)
```
