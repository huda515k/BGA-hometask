# Architecture Overview
**Author:** Huda Asim Nyazee

This project implements a functional UTXO-based blockchain with Proof-of-Work consensus and a P2P networking layer.

## Transaction Lifecycle

1.  **Wallet Creation**: A user generates a `Wallet`, which creates an ECDSA `keyPair` (secp256k1). The wallet's `address` is a 16-character hex fingerprint derived from the public key.
2.  **Transaction Creation**: The user selects unspent outputs (UTXOs) belonging to their address to fund a payment. A `Transaction` is created with these inputs and desired outputs (including change).
3.  **Signing**: The wallet signs the transaction ID using its private key. The public key is attached to the transaction signatures.
4.  **Mempool**: The signed transaction is submitted to the `Mempool`. It undergoes validation (signature check, double-spend check against pending transactions).
5.  **Block Inclusion**: A miner collects transactions from the mempool, adds a `coinbase` (reward) transaction, and encapsulates them into a `Block`.
6.  **Confirmation**: Once the block is mined and added to the `Blockchain`, the `UTXOSet` is updated. Spent outputs are removed, and new outputs are added.

## Role-Specific Design Choices

### Senior Web3 & Full Stack Engineering
For the core logic, I prioritized a strictly **UTXO-based model** (similar to Bitcoin) to ensure robust double-spend protection and clear transaction lineage. By using **secp256k1** (the industry standard for Ethereum and Bitcoin), I ensured that the cryptographic foundation is production-grade. The address generation uses a stable 16-char hex fingerprint, which balances security with URL-friendliness for API consumers. The API itself was designed to be stateful, providing real-time access to the Mempool and UTXO balances, which is critical for building responsive Web3 applications.

### Senior Frontend Engineering
To support high-quality Frontend UX, I focused on **API ergonomics**. I ensured that all transaction and block data is serialized into clean, deterministic JSON structures. Error handling in the API provides descriptive messages (e.g., "Insufficient balance" or "Invalid signature") rather than generic 500 errors, allowing frontend developers to build meaningful feedback loops for users. The `candidate/demo.js` script serves as a technical reference for how a frontend application should orchestrate the multi-step process of wallet creation, balance checking, and transaction submission.

### Senior DevOps Engineering
The infrastructure was designed for **reproducibility and scalability**. I implemented a multi-stage `Dockerfile` and a `docker-compose.yml` that creates a local peer-to-peer network out of the box. This allows for immediate integration testing of the P2P synchronization logic. Additionally, the `CI.yml` workflow ensures that the entire test suite—unit, integration, and API tests—is executed on every pull request, maintaining a high bar for system stability and preventing regressions in the core blockchain logic.

## Technical Details

### Proof-of-Work and Difficulty Adjustment
Mining involves finding a `nonce` that results in a block hash meeting the network's `difficulty` target. Every `DIFFICULTY_ADJUSTMENT_INTERVAL` (5 blocks), the network recalculates the required difficulty to maintain a stable block time of ~1 second, ensuring the chain remains secure as hash power fluctuates.

### P2P Networking
Nodes synchronize using a "Longest Chain Rule." When a peer broadcasts a valid chain that is longer than the local one, the node performs a `replaceChain` operation, rebuilding its internal UTXO set to reflect the new canonical state.
