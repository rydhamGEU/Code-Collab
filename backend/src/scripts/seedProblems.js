import mongoose from 'mongoose';
import { config } from '../config/index.js';
import { Problem } from '../models/Problem.js';

const problems = [
  {
    title: 'Two Sum',
    description: 'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.',
    constraints: '2 <= nums.length <= 10^4. Only one valid answer exists.',
    difficulty: 'easy',
    tags: ['array', 'hash-map'],
    examples: [
      { input: 'nums = [2,7,11,15], target = 9', output: '[0,1]', explanation: 'nums[0] + nums[1] == 9' },
    ],
    sampleTestCases: [
      { input: '2 7 11 15\n9', expectedOutput: '0 1' },
      { input: '3 2 4\n6', expectedOutput: '1 2' },
    ],
    hiddenTestCases: [
      { input: '3 3\n6', expectedOutput: '0 1' },
    ],
    timeLimit: 5000,
  },
  {
    title: 'Valid Parentheses',
    description: 'Given a string s containing just the characters (, ), {, }, [ and ], determine if the input string is valid.',
    constraints: '1 <= s.length <= 10^4. s consists of parentheses only.',
    difficulty: 'easy',
    tags: ['string', 'stack'],
    examples: [
      { input: '()', output: 'true', explanation: '' },
      { input: '()[]{}', output: 'true', explanation: '' },
    ],
    sampleTestCases: [
      { input: '()', expectedOutput: 'true' },
      { input: '([)]', expectedOutput: 'false' },
    ],
    hiddenTestCases: [
      { input: '{[]}', expectedOutput: 'true' },
    ],
    timeLimit: 5000,
  },
  {
    title: 'Merge Two Sorted Lists',
    description: 'Merge two sorted linked lists and return the head of the merged list.',
    constraints: '0 <= list lengths <= 50.',
    difficulty: 'easy',
    tags: ['linked-list', 'recursion'],
    examples: [
      { input: 'l1 = [1,2,4], l2 = [1,3,4]', output: '[1,1,2,3,4,4]', explanation: '' },
    ],
    sampleTestCases: [
      { input: '1 2 4\n1 3 4', expectedOutput: '1 1 2 3 4 4' },
    ],
    hiddenTestCases: [
      { input: '\n', expectedOutput: '' },
    ],
    timeLimit: 5000,
  },
  {
    title: 'Maximum Subarray',
    description: 'Find the contiguous subarray with the largest sum and return its sum.',
    constraints: '1 <= nums.length <= 10^5.',
    difficulty: 'medium',
    tags: ['array', 'dynamic-programming'],
    examples: [
      { input: '[-2,1,-3,4,-1,2,1,-5,4]', output: '6', explanation: 'Subarray [4,-1,2,1]' },
    ],
    sampleTestCases: [
      { input: '-2 1 -3 4 -1 2 1 -5 4', expectedOutput: '6' },
      { input: '1', expectedOutput: '1' },
    ],
    hiddenTestCases: [
      { input: '5 4 -1 7 8', expectedOutput: '23' },
    ],
    timeLimit: 5000,
  },
  {
    title: 'Binary Search',
    description: 'Given a sorted array and target, return the index of target or -1 if not found.',
    constraints: '1 <= nums.length <= 10^4. Array is sorted in ascending order.',
    difficulty: 'easy',
    tags: ['array', 'binary-search'],
    examples: [
      { input: 'nums = [-1,0,3,5,9,12], target = 9', output: '4', explanation: '' },
    ],
    sampleTestCases: [
      { input: '-1 0 3 5 9 12\n9', expectedOutput: '4' },
      { input: '-1 0 3 5 9 12\n2', expectedOutput: '-1' },
    ],
    hiddenTestCases: [
      { input: '5\n5', expectedOutput: '0' },
    ],
    timeLimit: 5000,
  },
  {
    title: 'Sliding Window Maximum',
    description: 'You are given an array and a window size k. Return the maximum element in each sliding window.',
    constraints: '1 <= k <= nums.length.',
    difficulty: 'hard',
    tags: ['array', 'sliding-window', 'deque'],
    examples: [
      { input: 'nums = [1,3,-1,-3,5,3,6,7], k = 3', output: '[3,3,5,5,6,7]', explanation: '' },
    ],
    sampleTestCases: [
      { input: '1 3 -1 -3 5 3 6 7\n3', expectedOutput: '3 3 5 5 6 7' },
    ],
    hiddenTestCases: [
      { input: '1\n1', expectedOutput: '1' },
    ],
    timeLimit: 5000,
  },
  {
    title: 'Reverse Linked List',
    description: 'Reverse a singly linked list and return the new head.',
    constraints: '0 <= number of nodes <= 5000.',
    difficulty: 'easy',
    tags: ['linked-list', 'recursion'],
    examples: [
      { input: '[1,2,3,4,5]', output: '[5,4,3,2,1]', explanation: '' },
    ],
    sampleTestCases: [
      { input: '1 2 3 4 5', expectedOutput: '5 4 3 2 1' },
    ],
    hiddenTestCases: [
      { input: '1', expectedOutput: '1' },
    ],
    timeLimit: 5000,
  },
  {
    title: 'Contains Duplicate',
    description: 'Given an integer array, return true if any value appears at least twice.',
    constraints: '1 <= nums.length <= 10^5.',
    difficulty: 'easy',
    tags: ['array', 'hash-set'],
    examples: [
      { input: '[1,2,3,1]', output: 'true', explanation: '' },
    ],
    sampleTestCases: [
      { input: '1 2 3 1', expectedOutput: 'true' },
      { input: '1 2 3 4', expectedOutput: 'false' },
    ],
    hiddenTestCases: [],
    timeLimit: 5000,
  },
  {
    title: 'Valid Anagram',
    description: 'Given two strings s and t, return true if t is an anagram of s.',
    constraints: '1 <= s.length, t.length <= 5*10^4. Only lowercase letters.',
    difficulty: 'easy',
    tags: ['string', 'hash-map'],
    examples: [
      { input: 's = "anagram", t = "nagaram"', output: 'true', explanation: '' },
    ],
    sampleTestCases: [
      { input: 'anagram\nnagaram', expectedOutput: 'true' },
      { input: 'rat\ncar', expectedOutput: 'false' },
    ],
    hiddenTestCases: [],
    timeLimit: 5000,
  },
  {
    title: 'Best Time to Buy and Sell Stock',
    description: 'You are given an array where prices[i] is the price on day i. Find the maximum profit from one buy and one sell.',
    constraints: '1 <= prices.length <= 10^5.',
    difficulty: 'easy',
    tags: ['array', 'two-pointers'],
    examples: [
      { input: '[7,1,5,3,6,4]', output: '5', explanation: 'Buy at 1, sell at 6' },
    ],
    sampleTestCases: [
      { input: '7 1 5 3 6 4', expectedOutput: '5' },
      { input: '7 6 4 3 1', expectedOutput: '0' },
    ],
    hiddenTestCases: [
      { input: '1 2', expectedOutput: '1' },
    ],
    timeLimit: 5000,
  },
  {
    title: 'Number of Islands',
    description: 'Given a 2D grid of 1 (land) and 0 (water), return the number of islands (connected 1s).',
    constraints: 'Grid dimensions <= 300.',
    difficulty: 'medium',
    tags: ['graph', 'dfs', 'bfs'],
    examples: [
      { input: 'grid = [["1","1","0"],["1","1","0"],["0","0","1"]]', output: '2', explanation: '' },
    ],
    sampleTestCases: [
      { input: '4 5\n1 1 0 0 0\n1 1 0 0 0\n0 0 1 0 0\n0 0 0 1 1', expectedOutput: '3' },
    ],
    hiddenTestCases: [
      { input: '1 1\n1', expectedOutput: '1' },
    ],
    timeLimit: 5000,
  },
  {
    title: 'Climbing Stairs',
    description: 'You are climbing stairs. You can climb 1 or 2 steps. In how many distinct ways can you climb n steps?',
    constraints: '1 <= n <= 45.',
    difficulty: 'easy',
    tags: ['dynamic-programming'],
    examples: [
      { input: 'n = 2', output: '2', explanation: '1+1 or 2' },
    ],
    sampleTestCases: [
      { input: '2', expectedOutput: '2' },
      { input: '3', expectedOutput: '3' },
    ],
    hiddenTestCases: [
      { input: '1', expectedOutput: '1' },
    ],
    timeLimit: 5000,
  },
  {
    title: 'Longest Substring Without Repeating Characters',
    description: 'Given a string s, find the length of the longest substring without repeating characters.',
    constraints: '0 <= s.length <= 5*10^4.',
    difficulty: 'medium',
    tags: ['string', 'sliding-window', 'hash-map'],
    examples: [
      { input: '"abcabcbb"', output: '3', explanation: 'abc' },
    ],
    sampleTestCases: [
      { input: 'abcabcbb', expectedOutput: '3' },
      { input: 'bbbbb', expectedOutput: '1' },
    ],
    hiddenTestCases: [
      { input: 'pwwkew', expectedOutput: '3' },
    ],
    timeLimit: 5000,
  },
  {
    title: '3Sum',
    description: 'Given an integer array, find all unique triplets that sum to zero.',
    constraints: '0 <= nums.length <= 3000.',
    difficulty: 'medium',
    tags: ['array', 'two-pointers', 'sorting'],
    examples: [
      { input: '[-1,0,1,2,-1,-4]', output: '[[-1,-1,2],[-1,0,1]]', explanation: '' },
    ],
    sampleTestCases: [
      { input: '-1 0 1 2 -1 -4', expectedOutput: '-1 -1 2 -1 0 1' },
    ],
    hiddenTestCases: [
      { input: '0 0 0', expectedOutput: '0 0 0' },
    ],
    timeLimit: 5000,
  },
  {
    title: 'Merge Intervals',
    description: 'Given an array of intervals [start, end], merge all overlapping intervals.',
    constraints: '1 <= intervals.length <= 10^4.',
    difficulty: 'medium',
    tags: ['array', 'sorting'],
    examples: [
      { input: '[[1,3],[2,6],[8,10],[15,18]]', output: '[[1,6],[8,10],[15,18]]', explanation: '' },
    ],
    sampleTestCases: [
      { input: '4\n1 3\n2 6\n8 10\n15 18', expectedOutput: '1 6 8 10 15 18' },
    ],
    hiddenTestCases: [],
    timeLimit: 5000,
  },
  {
    title: 'LRU Cache',
    description: 'Design an LRU (Least Recently Used) cache with get and put operations in O(1) time.',
    constraints: '1 <= capacity <= 3000. 0 <= key, value <= 10^4.',
    difficulty: 'medium',
    tags: ['design', 'hash-map', 'linked-list'],
    examples: [
      { input: 'Capacity 2, put(1,1), put(2,2), get(1), put(3,3), get(2)', output: '1 -1', explanation: '' },
    ],
    sampleTestCases: [
      { input: '2\nput 1 1\nput 2 2\nget 1\nput 3 3\nget 2', expectedOutput: '1\n-1' },
    ],
    hiddenTestCases: [],
    timeLimit: 5000,
  },
  {
    title: 'Kth Largest Element in Array',
    description: 'Find the kth largest element in an unsorted array.',
    constraints: '1 <= k <= nums.length <= 10^5.',
    difficulty: 'medium',
    tags: ['array', 'heap', 'quickselect'],
    examples: [
      { input: 'nums = [3,2,1,5,6,4], k = 2', output: '5', explanation: '' },
    ],
    sampleTestCases: [
      { input: '3 2 1 5 6 4\n2', expectedOutput: '5' },
      { input: '3 2 3 1 2 4 5 5 6\n4', expectedOutput: '4' },
    ],
    hiddenTestCases: [
      { input: '1\n1', expectedOutput: '1' },
    ],
    timeLimit: 5000,
  },
  {
    title: 'Course Schedule',
    description: 'There are numCourses courses. Some have prerequisites. Return true if you can finish all courses.',
    constraints: '1 <= numCourses <= 2000. 0 <= prerequisites.length <= 5000.',
    difficulty: 'medium',
    tags: ['graph', 'dfs', 'topological-sort'],
    examples: [
      { input: 'numCourses=2, prerequisites=[[1,0]]', output: 'true', explanation: '' },
    ],
    sampleTestCases: [
      { input: '2\n1\n1 0', expectedOutput: 'true' },
      { input: '2\n2\n1 0\n0 1', expectedOutput: 'false' },
    ],
    hiddenTestCases: [],
    timeLimit: 5000,
  },
  {
    title: 'Implement Trie',
    description: 'Implement a trie with insert, search, and startsWith methods.',
    constraints: '1 <= word length, prefix length <= 2000.',
    difficulty: 'medium',
    tags: ['design', 'trie'],
    examples: [
      { input: 'insert("apple"), search("apple"), search("app"), startsWith("app")', output: 'true false true', explanation: '' },
    ],
    sampleTestCases: [
      { input: 'insert apple\nsearch apple\nsearch app\nstartsWith app', expectedOutput: 'true\nfalse\ntrue' },
    ],
    hiddenTestCases: [],
    timeLimit: 5000,
  },
  {
    title: 'Coin Change',
    description: 'Given an array of coin denominations and a total amount, return the fewest number of coins needed. Return -1 if impossible.',
    constraints: '1 <= amount <= 10^4. 1 <= coins.length <= 12.',
    difficulty: 'medium',
    tags: ['dynamic-programming'],
    examples: [
      { input: 'coins = [1,2,5], amount = 11', output: '3', explanation: '5+5+1' },
    ],
    sampleTestCases: [
      { input: '1 2 5\n11', expectedOutput: '3' },
      { input: '2\n3', expectedOutput: '-1' },
    ],
    hiddenTestCases: [
      { input: '1\n0', expectedOutput: '0' },
    ],
    timeLimit: 5000,
  },
  {
    title: 'Product of Array Except Self',
    description: 'Given an integer array, return an array where output[i] is the product of all elements except nums[i]. No division.',
    constraints: '2 <= nums.length <= 10^5. Product fits in 32-bit integer.',
    difficulty: 'medium',
    tags: ['array', 'prefix-sum'],
    examples: [
      { input: '[1,2,3,4]', output: '[24,12,8,6]', explanation: '' },
    ],
    sampleTestCases: [
      { input: '1 2 3 4', expectedOutput: '24 12 8 6' },
    ],
    hiddenTestCases: [
      { input: '-1 1 0 -3 3', expectedOutput: '0 0 9 0 0' },
    ],
    timeLimit: 5000,
  },
  {
    title: 'Maximum Depth of Binary Tree',
    description: 'Given the root of a binary tree, return its maximum depth.',
    constraints: '0 <= number of nodes <= 10^4.',
    difficulty: 'easy',
    tags: ['tree', 'dfs'],
    examples: [
      { input: 'root = [3,9,20,null,null,15,7]', output: '3', explanation: '' },
    ],
    sampleTestCases: [
      { input: '3 9 20 null null 15 7', expectedOutput: '3' },
    ],
    hiddenTestCases: [
      { input: '1 null 2', expectedOutput: '2' },
    ],
    timeLimit: 5000,
  },
  {
    title: 'Same Tree',
    description: 'Given roots of two binary trees, return true if they are structurally identical and node values are the same.',
    constraints: '0 <= number of nodes <= 100.',
    difficulty: 'easy',
    tags: ['tree', 'dfs'],
    examples: [
      { input: 'p = [1,2,3], q = [1,2,3]', output: 'true', explanation: '' },
    ],
    sampleTestCases: [
      { input: '1 2 3\n1 2 3', expectedOutput: 'true' },
      { input: '1 2\n1 null 2', expectedOutput: 'false' },
    ],
    hiddenTestCases: [],
    timeLimit: 5000,
  },
  {
    title: 'Invert Binary Tree',
    description: 'Invert the given binary tree (swap left and right of every node).',
    constraints: '0 <= number of nodes <= 100.',
    difficulty: 'easy',
    tags: ['tree', 'dfs'],
    examples: [
      { input: '[4,2,7,1,3,6,9]', output: '[4,7,2,9,6,3,1]', explanation: '' },
    ],
    sampleTestCases: [
      { input: '4 2 7 1 3 6 9', expectedOutput: '4 7 2 9 6 3 1' },
    ],
    hiddenTestCases: [],
    timeLimit: 5000,
  },
  {
    title: 'Palindrome Linked List',
    description: 'Given the head of a singly linked list, return true if it is a palindrome.',
    constraints: '1 <= number of nodes <= 10^5.',
    difficulty: 'easy',
    tags: ['linked-list', 'two-pointers'],
    examples: [
      { input: '[1,2,2,1]', output: 'true', explanation: '' },
    ],
    sampleTestCases: [
      { input: '1 2 2 1', expectedOutput: 'true' },
      { input: '1 2', expectedOutput: 'false' },
    ],
    hiddenTestCases: [],
    timeLimit: 5000,
  },
  {
    title: 'Lowest Common Ancestor of BST',
    description: 'Given a BST and two nodes p and q, return the lowest common ancestor of p and q.',
    constraints: '2 <= number of nodes <= 10^4.',
    difficulty: 'easy',
    tags: ['tree', 'bst'],
    examples: [
      { input: 'root = [6,2,8,0,4,7,9,null,null,3,5], p = 2, q = 8', output: '6', explanation: '' },
    ],
    sampleTestCases: [
      { input: '6 2 8 0 4 7 9 null null 3 5\n2\n8', expectedOutput: '6' },
    ],
    hiddenTestCases: [],
    timeLimit: 5000,
  },
  {
    title: 'Serialize and Deserialize Binary Tree',
    description: 'Design an algorithm to serialize and deserialize a binary tree.',
    constraints: '0 <= number of nodes <= 10^4.',
    difficulty: 'hard',
    tags: ['tree', 'design', 'bfs'],
    examples: [
      { input: 'root = [1,2,3,null,null,4,5]', output: 'Same tree', explanation: '' },
    ],
    sampleTestCases: [
      { input: '1 2 3 null null 4 5', expectedOutput: '1 2 3 null null 4 5' },
    ],
    hiddenTestCases: [],
    timeLimit: 5000,
  },
];

/** Call after mongoose is connected. Seeds problems if collection is empty. Returns true if seeded. */
export async function seedIfEmpty() {
  const count = await Problem.countDocuments();
  if (count > 0) {
    console.log(`Problems in DB: ${count} (skipping seed).`);
    return false;
  }
  await Problem.insertMany(problems);
  console.log(`Seeded ${problems.length} problems into MongoDB.`);
  return true;
}

async function seed() {
  await mongoose.connect(config.mongoUri);
  await seedIfEmpty();
  process.exit(0);
}

// Only run when executed directly (npm run seed), not when imported
const isMain = process.argv[1]?.endsWith('seedProblems.js');
if (isMain) {
  seed().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
