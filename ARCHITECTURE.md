# Architecture Overview

This project implements a functional UTXO-based blockchain with Proof-of-Work consensus and a P2P networking layer.

## Transaction Lifecycle

1.  **Wallet Creation**: A user generates a `Wallet`, which creates an ECDSA `keyPair` (secp256k1). The wallet's `address` is a 16-character hex fingerprint derived from the public key.
2.  **Transaction Creation**: The user selects unspent outputs (UTXOs) belonging to their address to fund a payment. A `Transaction` is created with these inputs and desired outputs (including change).
3.  **Signing**: The wallet signs the transaction ID using its private key. The public key is attached to the transaction signatures.
4.  **Mempool**: The signed transaction is submitted to the `Mempool`. It undergoes validation (signature check, double-spend check against pending transactions).
5.  **Block Inclusion**: A miner collects transactions from the mempool, adds a `coinbase` (reward) transaction, and encapsulates them into a `Block`.
6.  **Confirmation**: Once the block is mined and added to the `Blockchain`, the `UTXOSet` is updated. Spent outputs are removed, and new outputs are added.

## Proof-of-Work and Difficulty Adjustment

*   **Mining**: The `Block.mine()` method increments a `nonce` until the block's hash starts with a specific number of zeros, defined by the `difficulty`.
*   **Retargeting**: Every `DIFFICULTY_ADJUSTMENT_INTERVAL` (5 blocks), the blockchain calculates the time taken to mine the last interval. If it's faster than the `TARGET_BLOCK_TIME_MS`, the difficulty increases; if slower, it decreases. This ensures a stable block production rate.

## P2P Networking and Canonical Chain

*   **Synchronization**: When a node joins the network, it connects to peers via WebSockets. Nodes exchange their current chains.
*   **Longest Chain Rule**: If a node receives a valid chain that is longer than its own, it adopts the new chain (`replaceChain`). This resolves forks and ensures all nodes eventually converge on the same "canonical" chain.
*   **Broadcasting**: New transactions and mined blocks are broadcast to all connected peers in real-time.

## Persistence

The blockchain state (the chain of blocks) is persisted as a JSON file using `src/storage/persistence.js`. This allows the node to resume its state after a restart.
