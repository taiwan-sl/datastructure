/* Pure tree + traversal logic (no DOM), shared by the animation. */
(function (global) {
  'use strict';

  const MODES = {
    pre: {
      key: 'pre',
      label: '前序 Pre-order',
      rule: 'Root → Left → Right',
      fn: 'preorder',
      hint: '先紀錄「根」，再遞迴左子樹、右子樹。用於複製整棵樹、產生前置運算式。',
      code: [
        'function preorder(node):',
        '    if node is null: return          # 空節點：直接回傳',
        '    visit(node)                      # 根先紀錄',
        '    preorder(node.left)',
        '    preorder(node.right)',
      ],
      lines: { call: 0, visit: 2, left: 3, right: 4, ret: 1 },
    },
    in: {
      key: 'in',
      label: '中序 In-order',
      rule: 'Left → Root → Right',
      fn: 'inorder',
      hint: '先走完左子樹，才紀錄根，再走右子樹。對二元搜尋樹會得到由小到大的排序。',
      code: [
        'function inorder(node):',
        '    if node is null: return          # 空節點：直接回傳',
        '    inorder(node.left)',
        '    visit(node)                      # 左之後才紀錄根',
        '    inorder(node.right)',
      ],
      lines: { call: 0, visit: 3, left: 2, right: 4, ret: 1 },
    },
    post: {
      key: 'post',
      label: '後序 Post-order',
      rule: 'Left → Right → Root',
      fn: 'postorder',
      hint: '先把左、右子樹都處理完，最後才紀錄根。用於求值與刪除整棵樹、後置運算式。',
      code: [
        'function postorder(node):',
        '    if node is null: return          # 空節點：直接回傳',
        '    postorder(node.left)',
        '    postorder(node.right)',
        '    visit(node)                      # 最後才紀錄根',
      ],
      lines: { call: 0, visit: 4, left: 2, right: 3, ret: 1 },
    },
  };

  const PRESETS = {
    balanced: { label: '平衡樹', tokens: [12, 5, 20, 3, 8, 15, 25] },
    leftSkew: { label: '左斜樹', tokens: [12, 5, null, 3, null, null, 1] },
    rightSkew: { label: '右斜樹', tokens: [12, null, 20, null, null, null, 30] },
    big: { label: '較大樹', tokens: [40, 20, 60, 10, 30, null, 70, null, 25] },
  };

  const NULL_TOKENS = new Set(['', 'null', 'NULL', 'Null', 'none', 'None', '-', '∅', 'x']);
  const ORDER = { pre: ['visit', 'left', 'right'], in: ['left', 'visit', 'right'], post: ['left', 'right', 'visit'] };

  /** tokens in level order (index = heap index, children 2i+1 / 2i+2) */
  function buildTree(tokens) {
    const nodes = new Map();
    const present = [];
    tokens.forEach((tok, i) => {
      const t = String(tok).trim();
      if (NULL_TOKENS.has(t)) return;
      const v = Number(t);
      if (!Number.isFinite(v)) return;
      nodes.set(i, {
        id: i, value: v, left: null, right: null, parent: null,
        depth: Math.floor(Math.log2(i + 1)), x: 0, y: 0,
      });
    });
    for (const [i, n] of nodes) {
      const li = 2 * i + 1, ri = 2 * i + 2;
      if (nodes.has(li)) { n.left = li; nodes.get(li).parent = i; }
      if (nodes.has(ri)) { n.right = ri; nodes.get(ri).parent = i; }
    }
    const tree = { nodes, root: present.length ? present[0] : null };
    for (const n of nodes.values()) if (n.parent == null) { tree.root = n.id; break; }
    layoutTree(tree);
    return tree;
  }

  function layoutTree(tree) {
    if (tree.root == null) return;
    const X = 78, Y = 92;
    let idx = 0;
    (function place(id) {
      const n = tree.nodes.get(id);
      if (n.left != null) place(n.left);
      n.x = idx * X; idx += 1;
      n.y = n.depth * Y;
      if (n.right != null) place(n.right);
    })(tree.root);
  }

  function ghostPos(n, side) {
    return { x: n.x + (side === 'left' ? -39 : 39), y: n.y + 92 };
  }

  /** Event stream for the animation: call / recur / null / visit / return */
  function buildEvents(tree, mode) {
    const L = MODES[mode].lines;
    const evs = [];
    if (tree.root == null) return evs;
    (function walk(id) {
      const n = tree.nodes.get(id);
      evs.push({ type: 'call', node: id, line: L.call });
      for (const s of ORDER[mode]) {
        if (s === 'visit') {
          evs.push({ type: 'visit', node: id, line: L.visit });
        } else {
          evs.push({ type: 'recur', node: id, side: s, line: L[s] });
          const child = s === 'left' ? n.left : n.right;
          if (child != null) walk(child);
          else evs.push({ type: 'null', parent: id, side: s, line: L[s] });
        }
      }
      evs.push({ type: 'return', node: id, line: L.ret });
    })(tree.root);
    return evs;
  }

  function traverse(tree, mode) {
    const out = [];
    (function walk(id) {
      if (id == null) return;
      const n = tree.nodes.get(id);
      for (const s of ORDER[mode]) {
        if (s === 'visit') out.push(n.value);
        else walk(s === 'left' ? n.left : n.right);
      }
    })(tree.root);
    return out;
  }

  const api = { MODES, PRESETS, ORDER, buildTree, layoutTree, ghostPos, buildEvents, traverse };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.TraversalCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
