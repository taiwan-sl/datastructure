"use strict";

class HashTable {
  constructor(bucketCount) {
    const count = bucketCount === undefined ? 8 : bucketCount;
    if (!Number.isInteger(count) || count < 1) {
      throw new RangeError("bucketCount must be a positive integer");
    }

    this.buckets = Array.from({ length: count }, () => []);
    this.size = 0;
  }

  hash(value) {
    const key = String(value);
    let hash = 5381;

    for (const character of key) {
      hash = (((hash << 5) + hash) ^ character.codePointAt(0)) >>> 0;
    }

    return hash % this.buckets.length;
  }

  insert(value) {
    const key = String(value);
    const index = this.hash(key);
    const bucket = this.buckets[index];

    if (bucket.includes(key)) {
      return false;
    }

    bucket.push(key);
    this.size += 1;
    return true;
  }

  search(value) {
    const key = String(value);
    const index = this.hash(key);

    return this.buckets[index].includes(key)
      ? { index, value: key }
      : null;
  }

  remove(value) {
    const key = String(value);
    const index = this.hash(key);
    const bucket = this.buckets[index];
    const valueIndex = bucket.indexOf(key);

    if (valueIndex === -1) {
      return false;
    }

    bucket.splice(valueIndex, 1);
    this.size -= 1;
    return true;
  }

  clear() {
    this.buckets = this.buckets.map(() => []);
    this.size = 0;
  }
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = HashTable;
}

if (typeof window !== "undefined") {
  window.HashTable = HashTable;
}