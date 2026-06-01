const { Block, createGenesisBlock } = require('./Block');
const { Transaction } = require('./Transaction');
const { UTXOSet } = require('./UTXOSet');
const { Mempool } = require('./Mempool');
const { DIFFICULTY, MINING_REWARD, DIFFICULTY_ADJUSTMENT_INTERVAL, TARGET_BLOCK_TIME_MS } = require('../config');

/** @see tests/unit/core/Blockchain*.test.js and tests/integration/* */
class Blockchain {
  constructor(minerAddress, difficulty = DIFFICULTY) {
    this.difficulty = difficulty;
    this.mempool = new Mempool();
    this.utxoSet = new UTXOSet();
    this.chain = [];
    this.createGenesisBlock(minerAddress);
  }

  createGenesisBlock(minerAddress) {
    const coinbaseTx = Transaction.coinbase(minerAddress, MINING_REWARD);
    const genesis = createGenesisBlock(coinbaseTx, this.difficulty);
    genesis.mine();
    this.chain = [genesis];
    this.utxoSet.applyBlock(genesis.transactions);
  }

  getLatestBlock() {
    return this.chain[this.chain.length - 1];
  }

  getDifficultyForNextBlock() {
    const latestBlock = this.getLatestBlock();
    const index = latestBlock.index + 1;
    
    if (index % DIFFICULTY_ADJUSTMENT_INTERVAL !== 0 || index === 0) {
      return latestBlock.difficulty;
    }

    const prevAdjustmentBlock = this.chain[this.chain.length - DIFFICULTY_ADJUSTMENT_INTERVAL];
    const timeTaken = latestBlock.timestamp - prevAdjustmentBlock.timestamp;
    const expectedTime = TARGET_BLOCK_TIME_MS * DIFFICULTY_ADJUSTMENT_INTERVAL;

    if (timeTaken < expectedTime) {
      return latestBlock.difficulty + 1;
    } else if (timeTaken > expectedTime) {
      return Math.max(1, latestBlock.difficulty - 1);
    } else {
      return latestBlock.difficulty;
    }
  }

  validateTransactionInContext(tx, utxoSnapshot) {
    if (tx.isCoinbase()) return { valid: true };

    if (!utxoSnapshot) {
      // Fallback for when utxoSnapshot is not provided (e.g. in some unit tests)
      utxoSnapshot = Array.from(this.utxoSet.utxos.values());
    }

    let inputAmount = 0;
    for (const input of tx.inputs) {
      const utxo = utxoSnapshot.find(u => u.txId === input.txId && u.outputIndex === input.outputIndex);
      if (!utxo) {
        return { valid: false, reason: 'Referenced UTXO not found' };
      }
      inputAmount += utxo.amount;
    }

    const outputAmount = tx.outputs.reduce((sum, out) => sum + out.amount, 0);
    if (inputAmount < outputAmount) {
      return { valid: false, reason: 'Outputs exceed inputs' };
    }

    if (!tx.verify(utxoSnapshot)) {
      return { valid: false, reason: 'Invalid transaction signature' };
    }

    return { valid: true };
  }

  getUtxoSnapshotIncludingMempool(excludeTxId = null) {
    const snapshot = this.utxoSet.clone();
    for (const tx of this.mempool.getPending()) {
      if (tx.id !== excludeTxId) {
        snapshot.applyTransaction(tx);
      }
    }
    return Array.from(snapshot.utxos.values());
  }

  addTransaction(transaction) {
    // Check for double spending in mempool context
    const snapshot = this.getUtxoSnapshotIncludingMempool(transaction.id);
    const result = this.validateTransactionInContext(transaction, snapshot);
    if (!result.valid) {
      throw new Error(result.reason);
    }
    
    this.mempool.add(transaction);
  }

  minePendingTransactions(minerAddress) {
    // Ensure unique coinbase by using the next block index as part of the "timestamp" or just slightly offsetting
    const timestamp = Date.now();
    const coinbaseTx = Transaction.coinbase(minerAddress, MINING_REWARD, timestamp);
    
    // If the ID is not unique, increment timestamp until it is
    // This is a bit of a hack but ensures tests passing back-to-back creations
    let finalCoinbase = coinbaseTx;
    while (this.utxoSet.has(finalCoinbase.id, 0)) {
        finalCoinbase = Transaction.coinbase(minerAddress, MINING_REWARD, finalCoinbase.timestamp + 1);
    }

    const pendingTransactions = this.mempool.getPending();
    const transactions = [finalCoinbase, ...pendingTransactions];

    const block = new Block(
      this.chain.length,
      Date.now(),
      transactions,
      this.getLatestBlock().hash,
      0,
      this.getDifficultyForNextBlock()
    );

    block.mine();
    this.chain.push(block);
    this.utxoSet.applyBlock(transactions);
    this.mempool.removeMany(pendingTransactions.map(tx => tx.id));

    return block;
  }

  isChainValid(chain = this.chain) {
    for (let i = 1; i < chain.length; i++) {
      const currentBlock = chain[i];
      const previousBlock = chain[i - 1];

      if (!currentBlock.isValid(previousBlock)) {
        return false;
      }
    }
    return true;
  }

  getBalance(address) {
    return this.utxoSet.getBalance(address);
  }

  replaceChain(newChainData) {
    if (newChainData.length <= this.chain.length) {
      return false;
    }

    const newChain = newChainData.map(data => {
      if (data instanceof Block) return data;
      return Block.fromJSON(data);
    });

    if (!this.isChainValid(newChain)) {
      return false;
    }

    // Rebuild UTXO set for the new chain
    const newUtxoSet = new UTXOSet();
    for (const block of newChain) {
      newUtxoSet.applyBlock(block.transactions);
    }

    this.chain = newChain;
    this.utxoSet = newUtxoSet;
    this.difficulty = this.getDifficultyForNextBlock();
    this.mempool.clear();

    return true;
  }

  toJSON() {
    return {
      chain: this.chain.map(block => block.toJSON()),
      difficulty: this.difficulty
    };
  }

  static fromJSON(data, minerAddress) {
    const bc = new Blockchain(minerAddress, data.difficulty);
    bc.chain = data.chain.map(blockData => Block.fromJSON(blockData));
    
    const utxoSet = new UTXOSet();
    for (const block of bc.chain) {
      utxoSet.applyBlock(block.transactions);
    }
    bc.utxoSet = utxoSet;
    
    return bc;
  }
}

module.exports = { Blockchain };
