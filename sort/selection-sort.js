"use strict";

/**
 * Sort an array in ascending order using selection sort.
 * The array is sorted in place and is also returned.
 *
 * @param {Array} array
 * @param {(a: *, b: *) => number} [compareFunction]
 * @returns {Array}
 */
function selectionSort(array, compareFunction) {
  if (!Array.isArray(array)) {
    throw new TypeError("array must be an array");
  }

  const compare = compareFunction || ((a, b) => a - b);
  if (typeof compare !== "function") {
    throw new TypeError("compareFunction must be a function");
  }

  const n = array.length;

  // Select the smallest remaining value and move it to position i.
  for (let i = 0; i < n - 1; i += 1) {
    let min = i;

    for (let j = i + 1; j < n; j += 1) {
      if (compare(array[j], array[min]) < 0) {
        min = j;
      }
    }

    if (min !== i) {
      const temporary = array[i];
      array[i] = array[min];
      array[min] = temporary;
    }
  }

  return array;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = selectionSort;
  module.exports.selectionSort = selectionSort;
}

if (typeof window !== "undefined") {
  window.selectionSort = selectionSort;
}
