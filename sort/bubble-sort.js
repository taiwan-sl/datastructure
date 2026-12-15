"use strict";

/**
 * Sort an array in ascending order using bubble sort.
 * The array is sorted in place and is also returned.
 *
 * @param {Array} array
 * @param {(a: *, b: *) => number} [compareFunction]
 * @returns {Array}
 */
function bubbleSort(array, compareFunction) {
  if (!Array.isArray(array)) {
    throw new TypeError("array must be an array");
  }

  const compare = compareFunction || ((a, b) => a - b);
  if (typeof compare !== "function") {
    throw new TypeError("compareFunction must be a function");
  }

  const n = array.length;

  // i = 0; while i < n - 1
  for (let i = 0; i < n - 1; i += 1) {
    let swapped = false;

    // j = 0; while j < n - 1 - i
    for (let j = 0; j < n - 1 - i; j += 1) {
      if (compare(array[j], array[j + 1]) > 0) {
        const temporary = array[j];
        array[j] = array[j + 1];
        array[j + 1] = temporary;
        swapped = true;
      }
    }

    // If no pair was swapped, the array is already sorted.
    if (!swapped) {
      break;
    }
  }

  return array;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = bubbleSort;
  module.exports.bubbleSort = bubbleSort;
}

if (typeof window !== "undefined") {
  window.bubbleSort = bubbleSort;
}

//test
var ary=[3,7,5,8,1];
bubbleSort(ary, function(a,b){return b-a;});
console.log(ary)

