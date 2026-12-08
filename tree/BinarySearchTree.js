"use strict";

class BinarySearchTree {
  constructor() {
    this.root = null;
    this.size = 0;
  }

  insert(value) {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new TypeError("value must be a finite number");
    }

    // An empty tree stores the first value as its root.
    if (this.root === null) {
      this.root = { value, left: null, right: null };
      this.size += 1;
      return true;
    }

    let current = this.root;

    while (true) {
      // Equal values are already present, so do not insert a duplicate.
      if (value === current.value) {
        return false;
      }

      const side = value < current.value ? "left" : "right";

      if (current[side] === null) {
        current[side] = { value, left: null, right: null };
        this.size += 1;
        return true;
      }

      // Continue the flowchart loop from the existing child.
      current = current[side];
    }
  }

  inOrder() {
    const values = [];
    const stack = [];
    let current = this.root;

    while (current !== null || stack.length > 0) {
      while (current !== null) {
        stack.push(current);
        current = current.left;
      }

      current = stack.pop();
      values.push(current.value);
      current = current.right;
    }

    return values;
  }
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = BinarySearchTree;
}
//driver, test unit
var bst=new BinarySearchTree();
bst.insert(50);
bst.insert(30);
bst.insert(25);
bst.insert(40);
bst.insert(35);
console.log(bst.inOrder());