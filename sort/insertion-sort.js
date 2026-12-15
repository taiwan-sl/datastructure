"use strict";

/**
 * Sort an array in ascending order using insertion sort.
 * The array is sorted in place and is also returned.
 *
 * @param {Array} array
 * @param {(a: *, b: *) => number} [compareFunction]
 * @returns {Array}
 */
function insertionSort(array, compareFunction) {
  if (!Array.isArray(array)) {
    throw new TypeError("array must be an array");
  }

  const compare = compareFunction || ((a, b) => a - b);
  if (typeof compare !== "function") {
    throw new TypeError("compareFunction must be a function");
  }

  const n = array.length;

  // Insert each key into its correct position in the sorted left portion.
  for (let i = 1; i < n; i += 1) {
    const key = array[i];
    let j = i - 1;

    while (j >= 0 && compare(array[j], key) > 0) {
      array[j + 1] = array[j];
      j -= 1;
    }

    array[j + 1] = key;
  }

  return array;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = insertionSort;
  module.exports.insertionSort = insertionSort;
}

if (typeof window !== "undefined") {
  window.insertionSort = insertionSort;
}
