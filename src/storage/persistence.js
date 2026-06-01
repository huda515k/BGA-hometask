const fs = require('fs').promises;
const { Blockchain } = require('../core/Blockchain');

/** @see tests/storage/persistence.test.js */
async function saveChain(filePath, blockchain) {
  const data = JSON.stringify(blockchain.toJSON(), null, 2);
  await fs.writeFile(filePath, data);
}

async function loadChain(filePath, minerAddress) {
  try {
    const data = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(data);
    return Blockchain.fromJSON(parsed, minerAddress);
  } catch (error) {
    if (error.code === 'ENOENT') {
      return null;
    }
    throw error;
  }
}

module.exports = { saveChain, loadChain };
