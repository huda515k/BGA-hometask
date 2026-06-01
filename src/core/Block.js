const { hashObject, meetsDifficulty } = require('../crypto/hash');
const { MerkleTree } = require('./MerkleTree');
const { Transaction } = require('./Transaction');

/** @see tests/unit/core/Block*.test.js */
class Block {
  constructor(
    index,
    timestamp,
    transactions,
    previousHash,
    nonce = 0,
    difficulty = 2,
    hash = null
  ) {
    this.index = index;
    this.timestamp = timestamp;
    this.transactions = transactions;
    this.previousHash = previousHash;
    this.nonce = nonce;
    this.difficulty = difficulty;
    this.merkleRoot = this.computeMerkleRoot();
    this.hash = hash || this.calculateHash();
  }

  computeMerkleRoot() {
    const leafData = this.transactions.map(tx => tx.id);
    const tree = new MerkleTree(leafData);
    return tree.root;
  }

  calculateHash() {
    return hashObject({
      index: this.index,
      timestamp: this.timestamp,
      merkleRoot: this.merkleRoot,
      previousHash: this.previousHash,
      nonce: this.nonce,
      difficulty: this.difficulty
    });
  }

  mine() {
    this.merkleRoot = this.computeMerkleRoot();
    while (!meetsDifficulty(this.hash, this.difficulty)) {
      this.nonce++;
      this.hash = this.calculateHash();
    }
  }

  isValid(previousBlock) {
    if (previousBlock) {
      if (this.index !== previousBlock.index + 1) return false;
      if (this.previousHash !== previousBlock.hash) return false;
    }

    if (this.hash !== this.calculateHash()) return false;
    if (this.merkleRoot !== this.computeMerkleRoot()) return false;
    if (!meetsDifficulty(this.hash, this.difficulty)) return false;

    return true;
  }

  toJSON() {
    return {
      index: this.index,
      timestamp: this.timestamp,
      transactions: this.transactions.map(tx => tx.toJSON()),
      previousHash: this.previousHash,
      nonce: this.nonce,
      difficulty: this.difficulty,
      hash: this.hash
    };
  }

  static fromJSON(data) {
    const transactions = data.transactions.map(txData => Transaction.fromJSON(txData));
    const block = new Block(
      data.index,
      data.timestamp,
      transactions,
      data.previousHash,
      data.nonce,
      data.difficulty,
      data.hash
    );
    return block;
  }
}

function createGenesisBlock(coinbaseTx, difficulty = 2) {
  return new Block(0, coinbaseTx.timestamp, [coinbaseTx], '0', 0, difficulty);
}

module.exports = { Block, createGenesisBlock };
