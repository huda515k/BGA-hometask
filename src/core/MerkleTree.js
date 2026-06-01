const { sha256 } = require('../crypto/hash');

/** @see tests/unit/core/MerkleTree.test.js */
class MerkleTree {
  constructor(leaves = []) {
    this.leaves = leaves;
    if (leaves.length === 0) {
      this.root = null;
      return;
    }
    this.tree = this.buildTree(leaves.map(leaf => sha256(leaf)));
    this.root = this.tree[this.tree.length - 1][0];
  }

  buildTree(hashedLeaves) {
    const tree = [hashedLeaves];
    let currentLevel = hashedLeaves;

    while (currentLevel.length > 1) {
      const nextLevel = [];
      for (let i = 0; i < currentLevel.length; i += 2) {
        const left = currentLevel[i];
        const right = (i + 1 < currentLevel.length) ? currentLevel[i + 1] : left;
        nextLevel.push(sha256(left + right));
      }
      tree.push(nextLevel);
      currentLevel = nextLevel;
    }

    return tree;
  }

  getProof(index) {
    if (index < 0 || index >= this.leaves.length) {
      return null;
    }

    const proof = [];
    let currentIndex = index;

    for (let i = 0; i < this.tree.length - 1; i++) {
      const level = this.tree[i];
      const isRightNode = currentIndex % 2 === 1;
      const siblingIndex = isRightNode ? currentIndex - 1 : currentIndex + 1;

      if (siblingIndex < level.length) {
        proof.push({
          position: isRightNode ? 'left' : 'right',
          data: level[siblingIndex]
        });
      } else {
        // If no sibling, it means it was duplicated from itself
        proof.push({
          position: 'right',
          data: level[currentIndex]
        });
      }

      currentIndex = Math.floor(currentIndex / 2);
    }

    return proof;
  }

  static verify(leaf, proof, root) {
    if (!root || !proof) return false;

    let hash = sha256(leaf);
    for (const node of proof) {
      if (node.position === 'left') {
        hash = sha256(node.data + hash);
      } else {
        hash = sha256(hash + node.data);
      }
    }

    return hash === root;
  }
}

module.exports = { MerkleTree };
