/** @see tests/unit/core/UTXOSet.test.js */
class UTXOSet {
  constructor() {
    this.utxos = new Map();
  }

  static key(txId, outputIndex) {
    return `${txId}:${outputIndex}`;
  }

  add(tx) {
    tx.outputs.forEach((output, index) => {
      this.utxos.set(UTXOSet.key(tx.id, index), {
        txId: tx.id,
        outputIndex: index,
        address: output.address,
        amount: output.amount
      });
    });
  }

  spend(tx) {
    if (tx.isCoinbase && tx.isCoinbase()) return; // Coinbase has no inputs to spend from UTXO set

    tx.inputs.forEach(input => {
      const key = UTXOSet.key(input.txId, input.outputIndex);
      if (!this.utxos.has(key)) {
        // This might happen during validation or if the chain is invalid
        // But for applyTransaction, we assume it's valid or we throw
      }
      this.utxos.delete(key);
    });
  }

  applyTransaction(tx) {
    this.spend(tx);
    this.add(tx);
  }

  applyBlock(transactions) {
    transactions.forEach(tx => this.applyTransaction(tx));
  }

  getBalance(address) {
    let balance = 0;
    for (const utxo of this.utxos.values()) {
      if (utxo.address === address) {
        balance += utxo.amount;
      }
    }
    return balance;
  }

  getUnspentForAddress(address) {
    const results = [];
    for (const utxo of this.utxos.values()) {
      if (utxo.address === address) {
        results.push(utxo);
      }
    }
    return results;
  }

  has(txId, outputIndex) {
    return this.utxos.has(UTXOSet.key(txId, outputIndex));
  }

  clone() {
    const copy = new UTXOSet();
    copy.utxos = new Map(this.utxos);
    return copy;
  }

  toJSON() {
    return Array.from(this.utxos.entries());
  }

  static fromJSON(entries) {
    const set = new UTXOSet();
    set.utxos = new Map(entries);
    return set;
  }
}

module.exports = { UTXOSet };
