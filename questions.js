(() => {
  'use strict';
  // Questions, options and answer key from the supplied final examination PDF.
  const deepFreeze = value => { if(value && typeof value === 'object') {Object.values(value).forEach(deepFreeze);Object.freeze(value);} return value; };
  const bank=deepFreeze([
  {
    "id": "q01",
    "type": "choice",
    "number": 1,
    "topic": "Tree Foundations",
    "q": "Which of the following best describes a tree data structure?",
    "opts": [
      "A collection of nodes connected in a circular arrangement.",
      "A connected structure consisting of nodes and edges without cycles.",
      "A linear collection of elements arranged in ascending order.",
      "A collection of nodes where every node must have two children."
    ],
    "a": 1,
    "sourcePage": 1,
    "feedback": "A connected structure consisting of nodes and edges without cycles."
  },
  {
    "id": "q02",
    "type": "choice",
    "number": 2,
    "topic": "Tree Foundations",
    "q": "If a nonempty tree contains 15 nodes, how many edges must it have?",
    "opts": [
      "15",
      "16",
      "13",
      "14"
    ],
    "a": 3,
    "sourcePage": 1,
    "feedback": "14"
  },
  {
    "id": "q03",
    "type": "choice",
    "number": 3,
    "topic": "Tree Foundations",
    "q": "Which statement correctly describes the relationship between the nodes in the given tree?",
    "opts": [
      "Nodes 25 and 35 are siblings because they share the same parent.",
      "Node 30 is a leaf because it has a parent.",
      "Node 40 is a descendant of node 25.",
      "Node 50 is the parent of node 30."
    ],
    "a": 0,
    "sourcePage": 1,
    "feedback": "Nodes 25 and 35 are siblings because they share the same parent.",
    "reference": {
      "type": "image",
      "src": "assets/trees-base.png",
      "title": "GIVEN TREE",
      "alt": "Root 40; left child 30 with children 25 and 35; right child 50 with children 45 and 60."
    }
  },
  {
    "id": "q04",
    "type": "choice",
    "number": 4,
    "topic": "Tree Foundations",
    "q": "What are the depth and height of node 30, respectively?",
    "opts": [
      "Depth = 0, Height = 2",
      "Depth = 2, Height = 0",
      "Depth = 1, Height = 1",
      "Depth = 2, Height = 2"
    ],
    "a": 2,
    "sourcePage": 1,
    "feedback": "Depth = 1, Height = 1",
    "reference": {
      "type": "image",
      "src": "assets/trees-base.png",
      "title": "GIVEN TREE",
      "alt": "Root 40; left child 30 with children 25 and 35; right child 50 with children 45 and 60."
    }
  },
  {
    "id": "q05",
    "type": "choice",
    "number": 5,
    "topic": "Tree Foundations",
    "q": "What distinguishes a binary tree from a general tree?",
    "opts": [
      "A binary tree must always contain sorted values.",
      "Each node in a binary tree can have at most two children.",
      "Every node in a binary tree must have exactly two children.",
      "A binary tree must always be height-balanced."
    ],
    "a": 1,
    "sourcePage": 1,
    "feedback": "Each node in a binary tree can have at most two children."
  },
  {
    "id": "q06",
    "type": "choice",
    "number": 6,
    "topic": "Tree Traversals",
    "q": "Which data structure is primarily used by Breadth-First Search (BFS) to process nodes level by level?",
    "opts": [
      "Stack",
      "Binary Search Tree",
      "Array sorted in descending order",
      "Queue"
    ],
    "a": 3,
    "sourcePage": 2,
    "feedback": "Queue"
  },
  {
    "id": "q07",
    "type": "choice",
    "number": 7,
    "topic": "Tree Traversals",
    "q": "What is the correct Breadth-First Search (BFS) traversal sequence?",
    "opts": [
      "40, 30, 50, 25, 35, 45, 60",
      "40, 30, 25, 35, 50, 45, 60",
      "25, 30, 35, 40, 45, 50, 60",
      "25, 35, 30, 45, 60, 50, 40"
    ],
    "a": 0,
    "sourcePage": 2,
    "feedback": "40, 30, 50, 25, 35, 45, 60",
    "reference": {
      "type": "image",
      "src": "assets/trees-base.png",
      "title": "GIVEN TREE",
      "alt": "Root 40; left child 30 with children 25 and 35; right child 50 with children 45 and 60."
    }
  },
  {
    "id": "q08",
    "type": "choice",
    "number": 8,
    "topic": "Tree Traversals",
    "q": "What is the correct preorder traversal sequence?",
    "opts": [
      "25, 35, 30, 45, 60, 50, 40",
      "40, 30, 50, 25, 35, 45, 60",
      "40, 30, 25, 35, 50, 45, 60",
      "25, 30, 35, 40, 45, 50, 60"
    ],
    "a": 2,
    "sourcePage": 2,
    "feedback": "40, 30, 25, 35, 50, 45, 60",
    "reference": {
      "type": "image",
      "src": "assets/trees-base.png",
      "title": "GIVEN TREE",
      "alt": "Root 40; left child 30 with children 25 and 35; right child 50 with children 45 and 60."
    }
  },
  {
    "id": "q09",
    "type": "choice",
    "number": 9,
    "topic": "Tree Traversals",
    "q": "What is the correct inorder traversal sequence?",
    "opts": [
      "40, 30, 25, 35, 50, 45, 60",
      "25, 30, 35, 40, 45, 50, 60",
      "25, 35, 30, 45, 60, 50, 40",
      "60, 50, 45, 40, 35, 30, 25"
    ],
    "a": 1,
    "sourcePage": 3,
    "feedback": "25, 30, 35, 40, 45, 50, 60",
    "reference": {
      "type": "image",
      "src": "assets/trees-base.png",
      "title": "GIVEN TREE",
      "alt": "Root 40; left child 30 with children 25 and 35; right child 50 with children 45 and 60."
    }
  },
  {
    "id": "q10",
    "type": "choice",
    "number": 10,
    "topic": "Tree Traversals",
    "q": "What is the correct postorder traversal sequence?",
    "opts": [
      "40, 30, 50, 25, 35, 45, 60",
      "25, 30, 35, 40, 45, 50, 60",
      "40, 30, 25, 35, 50, 45, 60",
      "25, 35, 30, 45, 60, 50, 40"
    ],
    "a": 3,
    "sourcePage": 3,
    "feedback": "25, 35, 30, 45, 60, 50, 40",
    "reference": {
      "type": "image",
      "src": "assets/trees-base.png",
      "title": "GIVEN TREE",
      "alt": "Root 40; left child 30 with children 25 and 35; right child 50 with children 45 and 60."
    }
  },
  {
    "id": "q11",
    "type": "choice",
    "number": 11,
    "topic": "Tree Traversals",
    "q": "Consider the following Python implementation of preorder traversal. What is the purpose of the condition if node is not None?",
    "opts": [
      "To stop processing when an empty child reference is reached.",
      "To determine whether the tree is balanced.",
      "To compare the values of the left and right children.",
      "To ensure that the nodes are printed in ascending order."
    ],
    "a": 0,
    "sourcePage": 4,
    "feedback": "To stop processing when an empty child reference is reached.",
    "referenceLabel": "Python code from the assessment",
    "referenceCode": "def preorder(node):\n    if node is not None:\n        print(node.data)\n        preorder(node.left)\n        preorder(node.right)"
  },
  {
    "id": "q12",
    "type": "choice",
    "number": 12,
    "topic": "Tree Traversals",
    "q": "What is the time complexity of performing a complete traversal on a binary tree containing n nodes?",
    "opts": [
      "O(1)",
      "O(log n)",
      "O(n)",
      "O(n²)"
    ],
    "a": 2,
    "sourcePage": 4,
    "feedback": "O(n)"
  },
  {
    "id": "q13",
    "type": "choice",
    "number": 13,
    "topic": "BST Operations",
    "q": "Consider the following binary tree. Why is this tree not a valid Binary Search Tree?",
    "opts": [
      "Node 30 has only one child.",
      "Node 50 does not have any children.",
      "Node 45 is in the left subtree of 40 even though it is greater than 40.",
      "Node 40 is greater than its left child."
    ],
    "a": 2,
    "sourcePage": 4,
    "feedback": "Node 45 is in the left subtree of 40 even though it is greater than 40.",
    "reference": {
      "type": "image",
      "src": "assets/trees-invalid.png",
      "title": "GIVEN TREE",
      "alt": "Root 40; left child 30 with right child 45; right child 50."
    }
  },
  {
    "id": "q14",
    "type": "choice",
    "number": 14,
    "topic": "BST Operations",
    "q": "If a BST search is performed to locate the value 45, which sequence of nodes will be visited?",
    "opts": [
      "40 → 30 → 35 → 45",
      "40 → 50 → 45",
      "40 → 50 → 60 → 45",
      "25 → 30 → 40 → 45"
    ],
    "a": 1,
    "sourcePage": 5,
    "feedback": "40 → 50 → 45",
    "reference": {
      "type": "image",
      "src": "assets/trees-base.png",
      "title": "GIVEN TREE",
      "alt": "Root 40; left child 30 with children 25 and 35; right child 50 with children 45 and 60."
    }
  },
  {
    "id": "q15",
    "type": "choice",
    "number": 15,
    "topic": "BST Operations",
    "q": "If the value 47 is inserted into the given BST, where should it be placed?",
    "opts": [
      "As the left child of node 45.",
      "As the right child of node 35.",
      "As the left child of node 60.",
      "As the right child of node 45."
    ],
    "a": 3,
    "sourcePage": 5,
    "feedback": "As the right child of node 45.",
    "reference": {
      "type": "image",
      "src": "assets/trees-base.png",
      "title": "GIVEN TREE",
      "alt": "Root 40; left child 30 with children 25 and 35; right child 50 with children 45 and 60."
    }
  },
  {
    "id": "q16",
    "type": "choice",
    "number": 16,
    "topic": "BST Operations",
    "q": "What is the inorder successor of node 40?",
    "opts": [
      "45",
      "35",
      "50",
      "60"
    ],
    "a": 0,
    "sourcePage": 5,
    "feedback": "45",
    "reference": {
      "type": "image",
      "src": "assets/trees-base.png",
      "title": "GIVEN TREE",
      "alt": "Root 40; left child 30 with children 25 and 35; right child 50 with children 45 and 60."
    }
  },
  {
    "id": "q17",
    "type": "choice",
    "number": 17,
    "topic": "BST Operations",
    "q": "Consider the following BST. If node 30 is deleted, what should happen to node 35?",
    "opts": [
      "Node 35 should also be deleted.",
      "Node 35 should become the new root of the entire tree.",
      "Node 35 should become the left child of node 40.",
      "Node 35 should become the right child of node 50."
    ],
    "a": 2,
    "sourcePage": 6,
    "feedback": "Node 35 should become the left child of node 40.",
    "reference": {
      "type": "image",
      "src": "assets/trees-one-child.png",
      "title": "GIVEN TREE",
      "alt": "Root 40; left child 30 with right child 35; right child 50 with children 45 and 60."
    }
  },
  {
    "id": "q18",
    "type": "choice",
    "number": 18,
    "topic": "BST Operations",
    "q": "When deleting node 30, which has two children in the original seven-node BST, which key should replace it using the inorder successor method?",
    "opts": [
      "25",
      "35",
      "40",
      "45"
    ],
    "a": 1,
    "sourcePage": 7,
    "feedback": "35",
    "reference": {
      "type": "image",
      "src": "assets/trees-base.png",
      "title": "GIVEN TREE",
      "alt": "Root 40; left child 30 with children 25 and 35; right child 50 with children 45 and 60."
    }
  },
  {
    "id": "q19",
    "type": "choice",
    "number": 19,
    "topic": "BST Operations",
    "q": "Consider the following Python function applied to the original seven-node BST. What value will the function return?",
    "opts": [
      "40",
      "60",
      "30",
      "25"
    ],
    "a": 3,
    "sourcePage": 7,
    "feedback": "25",
    "referenceLabel": "Python code from the assessment",
    "referenceCode": "def find_min(root):\n    if root is None:\n        return None\n\n    while root.left is not None:\n        root = root.left\n\n    return root.data",
    "reference": {
      "type": "image",
      "src": "assets/trees-base.png",
      "title": "GIVEN TREE",
      "alt": "Root 40; left child 30 with children 25 and 35; right child 50 with children 45 and 60."
    }
  },
  {
    "id": "q20",
    "type": "choice",
    "number": 20,
    "topic": "BST Operations",
    "q": "Suppose the values 10, 20, 30, 40, and 50 are inserted sequentially into an initially empty ordinary BST without balancing. What is the resulting tree structure and its worst-case search complexity?",
    "opts": [
      "A skewed BST with O(n) search complexity.",
      "A balanced BST with O(log n) search complexity.",
      "A complete binary tree with O(1) search complexity.",
      "An AVL tree with O(log n) search complexity."
    ],
    "a": 0,
    "sourcePage": 8,
    "feedback": "A skewed BST with O(n) search complexity.",
    "reference": {
      "type": "image",
      "src": "assets/trees-skewed.png",
      "title": "GIVEN TREE",
      "alt": "Root 10 with successive right children 20, 30, 40, 50."
    }
  },
  {
    "id": "q21",
    "type": "choice",
    "number": 21,
    "topic": "AVL Balance",
    "q": "Which statement best defines an AVL tree?",
    "opts": [
      "A binary tree that requires every node to have exactly two children.",
      "A self-balancing Binary Search Tree in which the left and right subtree heights of every node differ by at most one.",
      "A binary tree that requires both subtrees to contain an equal number of nodes.",
      "A Binary Search Tree that never requires structural modifications."
    ],
    "a": 1,
    "sourcePage": 9,
    "feedback": "A self-balancing Binary Search Tree in which the left and right subtree heights of every node differ by at most one."
  },
  {
    "id": "q22",
    "type": "choice",
    "number": 22,
    "topic": "AVL Balance",
    "q": "Consider the following tree. \nBF = h(left subtree) − h(right subtree)\n Using the balance factor formula discussed in the lecture, what is the balance factor of node 40?",
    "opts": [
      "−2",
      "−1",
      "0",
      "+1"
    ],
    "a": 3,
    "sourcePage": 9,
    "feedback": "+1",
    "reference": {
      "type": "image",
      "src": "assets/trees-balance.png",
      "title": "GIVEN TREE",
      "alt": "Root 40; left child 30 with children 25 and 35; right child 50 with no children."
    }
  },
  {
    "id": "q23",
    "type": "choice",
    "number": 23,
    "topic": "AVL Balance",
    "q": "A BST has a root with a balance factor of 0. However, one of its descendants has a balance factor of +2. Which conclusion is correct?",
    "opts": [
      "The tree is an AVL tree because the root is balanced.",
      "The tree is an AVL tree because positive balance factors are always acceptable.",
      "The tree is not an AVL tree because every node must satisfy the balance condition.",
      "The tree is not a BST because its balance factor is positive."
    ],
    "a": 2,
    "sourcePage": 9,
    "feedback": "The tree is not an AVL tree because every node must satisfy the balance condition."
  },
  {
    "id": "q24",
    "type": "choice",
    "number": 24,
    "topic": "AVL Rotations and Updates",
    "q": "The values 30, 20, and 10 are inserted into an initially empty AVL tree in that order. Before rebalancing, the tree has the following structure: Which imbalance occurs, and what rotation should be performed?",
    "opts": [
      "LL imbalance; single right rotation at node 30.",
      "RR imbalance; single left rotation at node 30.",
      "LR imbalance; double rotation at node 20.",
      "RL imbalance; double rotation at node 10."
    ],
    "a": 0,
    "sourcePage": 9,
    "feedback": "LL imbalance; single right rotation at node 30.",
    "reference": {
      "type": "image",
      "src": "assets/trees-ll.png",
      "title": "GIVEN TREE",
      "alt": "Root 30, left child 20, left grandchild 10."
    }
  },
  {
    "id": "q25",
    "type": "choice",
    "number": 25,
    "topic": "AVL Rotations and Updates",
    "q": "The values 10, 20, and 30 are inserted into an initially empty AVL tree in that order. Which operation correctly restores the AVL balance condition?",
    "opts": [
      "Perform a single right rotation at node 10.",
      "Perform a single left rotation at node 10.",
      "Perform a right rotation at node 20 followed by a left rotation at node 10.",
      "Perform a left rotation at node 30."
    ],
    "a": 1,
    "sourcePage": 10,
    "feedback": "Perform a single left rotation at node 10.",
    "reference": {
      "type": "image",
      "src": "assets/trees-rr.png",
      "title": "GIVEN TREE",
      "alt": "Root 10, right child 20, right grandchild 30."
    }
  },
  {
    "id": "q26",
    "type": "choice",
    "number": 26,
    "topic": "AVL Rotations and Updates",
    "q": "Consider the following AVL insertion imbalance. Which sequence of rotations correctly repairs this imbalance?",
    "opts": [
      "Right rotation at 30 only.",
      "Left rotation at 30 followed by a right rotation at 10.",
      "Right rotation at 10 followed by a left rotation at 30.",
      "Left rotation at 10 followed by a right rotation at 30."
    ],
    "a": 3,
    "sourcePage": 10,
    "feedback": "Left rotation at 10 followed by a right rotation at 30.",
    "reference": {
      "type": "image",
      "src": "assets/trees-lr.png",
      "title": "GIVEN TREE",
      "alt": "Root 30, left child 10, and 10 has right child 20."
    }
  },
  {
    "id": "q27",
    "type": "choice",
    "number": 27,
    "topic": "AVL Rotations and Updates",
    "q": "Consider the following AVL insertion imbalance. What type of imbalance is present, and how should it be corrected?",
    "opts": [
      "RL imbalance; rotate right at 30, then rotate left at 10.",
      "LR imbalance; rotate left at 10, then rotate right at 30.",
      "RR imbalance; rotate left at 10 only.",
      "LL imbalance; rotate right at 30 only."
    ],
    "a": 0,
    "sourcePage": 10,
    "feedback": "RL imbalance; rotate right at 30, then rotate left at 10.",
    "reference": {
      "type": "image",
      "src": "assets/trees-rl.png",
      "title": "GIVEN TREE",
      "alt": "Root 10, right child 30, and 30 has left child 20."
    }
  },
  {
    "id": "q28",
    "type": "choice",
    "number": 28,
    "topic": "AVL Rotations and Updates",
    "q": "Which of the following represents the correct procedure for inserting a new key into an AVL tree?",
    "opts": [
      "Perform a rotation, insert the key, and ignore the balance factors.",
      "Insert the key at any empty position and rearrange all the keys afterward.",
      "Insert using BST rules, update heights, check balance factors, and perform the appropriate rotation if necessary.",
      "Insert using BST rules and perform a rotation after every insertion, regardless of the balance factor."
    ],
    "a": 2,
    "sourcePage": 11,
    "feedback": "Insert using BST rules, update heights, check balance factors, and perform the appropriate rotation if necessary."
  },
  {
    "id": "q29",
    "type": "choice",
    "number": 29,
    "topic": "AVL Rotations and Updates",
    "q": "Consider the following AVL tree. After deleting node 40, node 30 has a balance factor of +2, while its left child has a balance factor of 0. What should be done?",
    "opts": [
      "Perform a double left-right rotation.",
      "Perform a single right rotation at node 30 and continue checking the affected ancestors, if any.",
      "Perform a single left rotation at node 30.",
      "Do nothing because node 20 has a balance factor of 0."
    ],
    "a": 1,
    "sourcePage": 11,
    "feedback": "Perform a single right rotation at node 30 and continue checking the affected ancestors, if any.",
    "reference": {
      "type": "image",
      "src": "assets/trees-deletion.png",
      "title": "GIVEN TREE",
      "alt": "Root 30; left child 20 with children 10 and 25; right child 40."
    }
  },
  {
    "id": "q30",
    "type": "choice",
    "number": 30,
    "topic": "AVL Rotations and Updates",
    "q": "Why does an AVL tree guarantee better worst-case search performance than an ordinary unbalanced BST?",
    "opts": [
      "AVL trees maintain logarithmic height, guaranteeing O(log n) worst-case search, insertion, and deletion.",
      "AVL trees store their keys in an array, guaranteeing O(1) search.",
      "AVL trees use BFS to visit every node before finding the target.",
      "AVL trees eliminate the need for key comparisons during searching."
    ],
    "a": 0,
    "sourcePage": 11,
    "feedback": "AVL trees maintain logarithmic height, guaranteeing O(log n) worst-case search, insertion, and deletion."
  }
]);
  const worldIds=deepFreeze([["q01", "q02", "q03", "q04", "q05", "q06", "q07"], ["q08", "q09", "q10", "q11", "q12", "q13"], ["q14", "q15", "q16", "q17", "q18", "q19"], ["q20", "q21", "q22", "q23", "q24", "q25"], ["q26", "q27", "q28", "q29", "q30"]]);
  const byId=new Map(bank.map(item=>[item.id,item]));
  function get(id){const item=byId.get(id);if(!item)throw new Error('Unknown question: '+id);return item;}
  function validate(){
    if(bank.length!==30||bank.some(q=>q.type!=='choice'))throw new Error('Trees assessment requires 30 MCQs.');
    if(new Set(bank.map(q=>q.id)).size!==30)throw new Error('Duplicate question IDs.');
    for(const q of bank){
      if(!q.q||!q.topic||q.opts.length!==4||!Number.isInteger(q.a)||q.a<0||q.a>3)throw new Error(q.id+' has invalid choices.');
    }
    const assigned=worldIds.flat();
    if(assigned.length!==30||new Set(assigned).size!==30||assigned.some(id=>!byId.has(id)))throw new Error('Invalid world assignment.');
    if(worldIds.map(ids=>ids.length).join(',')!=='7,6,6,6,5')throw new Error('World question counts changed.');
    return true;
  }
  window.BitboundQuestions=Object.freeze({bank,worldIds,get,validate,source:"Trees_BST_AVL_30_Item_Examination_final.pdf",version:"trees-bst-avl-v1"});
})();
