const { hashObject } = require('../crypto/hash');
const { signData, verifySignature, publicKeyFingerprint } = require('../crypto/keyPair');
const { COINBASE_TX_ID } = require('../config');

/** @see tests/unit/core/Transaction*.test.js */
class Transaction {
  constructor(inputs = [], outputs = [], timestamp = Date.now()) {
    this.inputs = inputs;
    this.outputs = outputs;
    this.timestamp = timestamp;
    this.signatures = {};
    this.id = this.calculateId();
  }

  static coinbase(recipientAddress, amount, timestamp = Date.now()) {
    const inputs = [{
      txId: COINBASE_TX_ID,
      outputIndex: 0
    }];
    const outputs = [{
      address: recipientAddress,
      amount
    }];
    const tx = new Transaction(inputs, outputs, timestamp);
    return tx;
  }

  static create(senderAddress, recipientAddress, amount, utxos, changeAddress) {
    let totalInputAmount = 0;
    const inputs = [];
    
    for (const utxo of utxos) {
      if (utxo.address === senderAddress) {
        inputs.push({
          txId: utxo.txId,
          outputIndex: utxo.outputIndex
        });
        totalInputAmount += utxo.amount;
        if (totalInputAmount >= amount) break;
      }
    }

    if (totalInputAmount < amount) {
      throw new Error('Insufficient balance');
    }

    const outputs = [{
      address: recipientAddress,
      amount
    }];

    const change = totalInputAmount - amount;
    if (change > 0) {
      outputs.push({
        address: changeAddress || senderAddress,
        amount: change
      });
    }

    return new Transaction(inputs, outputs);
  }

  calculateId() {
    // We should not include signatures in the ID calculation to avoid circular dependency
    // and because signatures are created FOR a specific transaction ID.
    return hashObject({
      inputs: this.inputs.map(i => ({ txId: i.txId, outputIndex: i.outputIndex })),
      outputs: this.outputs,
      timestamp: this.timestamp
    });
  }

  getSigningPayload(inputIndex) {
    return this.id;
  }

  sign(privateKey, publicKey) {
    if (this.isCoinbase()) {
      throw new Error('Cannot sign coinbase');
    }

    this.signatures._publicKey = publicKey;
    this.inputs.forEach((input, index) => {
      this.signatures[index] = signData(privateKey, this.getSigningPayload(index));
    });
  }

  verify(utxoSnapshot = []) {
    if (this.isCoinbase()) {
      return true;
    }

    if (this.id !== this.calculateId()) {
      return false;
    }

    const publicKey = this.signatures._publicKey;
    const providedFingerprint = publicKey ? publicKeyFingerprint(publicKey) : null;

    for (let i = 0; i < this.inputs.length; i++) {
      const signature = this.signatures[i];
      if (!signature) return false;

      let inputPublicKey = publicKey;
      
      const input = this.inputs[i];
      const utxo = utxoSnapshot.find(u => u.txId === input.txId && u.outputIndex === input.outputIndex);
      if (utxo) {
        // If we have the UTXO, we MUST verify the provided public key matches the UTXO address
        if (providedFingerprint !== utxo.address) {
          return false;
        }
      }

      if (!inputPublicKey || !verifySignature(inputPublicKey, this.getSigningPayload(i), signature)) {
        return false;
      }
    }
    return true;
  }

  isCoinbase() {
    return this.inputs.length === 1 && this.inputs[0].txId === COINBASE_TX_ID;
  }

  toJSON() {
    return {
      id: this.id,
      inputs: this.inputs,
      outputs: this.outputs,
      timestamp: this.timestamp,
      signatures: this.signatures,
    };
  }

  static fromJSON(data) {
    const tx = new Transaction(data.inputs, data.outputs, data.timestamp);
    tx.id = data.id;
    tx.signatures = data.signatures || {};
    return tx;
  }
}

module.exports = { Transaction };
