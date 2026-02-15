/**
 * Function-only boilerplate per language. User completes only the solution function.
 * Use readline() for input and console.log() for output (JS). Other languages are for display/consistency.
 */
export function getBoilerplate(language) {
  const lang = (language || 'javascript').toLowerCase();
  const templates = {
    javascript: `// Complete the function below. Use readline() for input, console.log() for output.
function solve() {
  const line = readline();
  // parse input, compute answer, then:
  // console.log(yourResult);
}
solve();
`,
    python: `# Complete the function below. Input from stdin, print() for output.
def solve():
    # line = input()
    # your logic here
    # print(result)
    pass

solve()
`,
    cpp: `// Complete the function only. Do not change signature.
// class TreeNode, etc. are available as needed.
class Solution {
public:
    // Complete this function
    int solve() {
        // your code here
        return 0;
    }
};
`,
    java: `// Complete the method only. Do not change class or method signature.
class Solution {
    // Complete this method
    public int solve() {
        // your code here
        return 0;
    }
}
`,
  };
  return templates[lang] || templates.javascript;
}

export const SUPPORTED_LANGUAGES = [
  { value: 'javascript', label: 'JavaScript' },
  { value: 'python', label: 'Python' },
  { value: 'cpp', label: 'C++' },
  { value: 'java', label: 'Java' },
];
