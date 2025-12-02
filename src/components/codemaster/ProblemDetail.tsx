import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Play, Send, CheckCircle2, XCircle, Clock, Code2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from 'miaoda-auth-react';
import { codeMasterApi } from '@/db/api';
import type { CodeProblem, CodeSubmission } from '@/types/types';
import Editor from '@monaco-editor/react';

const LANGUAGE_IDS: Record<string, number> = {
  c: 50,
  cpp: 54,
  java: 62
};

const DEFAULT_CODE_TEMPLATES = {
  c: `#include <stdio.h>

int main() {
    // Your code here
    return 0;
}`,
  cpp: `#include <iostream>
using namespace std;

int main() {
    // Your code here
    return 0;
}`,
  java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        // Your code here
    }
}`
};

export default function ProblemDetail() {
  const { problemId } = useParams<{ problemId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();

  const [problem, setProblem] = useState<CodeProblem | null>(null);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState<'c' | 'cpp' | 'java'>('cpp');
  const [customInput, setCustomInput] = useState('');
  const [output, setOutput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [testResults, setTestResults] = useState<any[]>([]);
  const [rubricResults, setRubricResults] = useState<any[]>([]);
  const [totalMarks, setTotalMarks] = useState<number | null>(null);
  const [submissions, setSubmissions] = useState<CodeSubmission[]>([]);
  const [activeTab, setActiveTab] = useState('description');
  const [assignment, setAssignment] = useState<any>(null);
  const [isAssignedProblem, setIsAssignedProblem] = useState(false);

  useEffect(() => {
    if (problemId) {
      fetchProblem();
      if (user) {
        fetchSubmissions();
        checkIfAssigned();
      }
    }
  }, [problemId, user]);

  useEffect(() => {
    // Set default code template when language changes
    if (problem) {
      const template = problem[`solution_template_${language}` as keyof CodeProblem] as string;
      setCode(template || DEFAULT_CODE_TEMPLATES[language]);
    } else {
      setCode(DEFAULT_CODE_TEMPLATES[language]);
    }
  }, [language, problem]);

  const fetchProblem = async () => {
    if (!problemId) return;
    try {
      const data = await codeMasterApi.getProblem(problemId);
      setProblem(data);
      const template = data[`solution_template_${language}` as keyof CodeProblem] as string;
      setCode(template || DEFAULT_CODE_TEMPLATES[language]);
    } catch (error) {
      console.error('Error fetching problem:', error);
      toast({
        title: 'Error',
        description: 'Failed to load problem',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchSubmissions = async () => {
    if (!user || !problemId) return;
    try {
      const data = await codeMasterApi.getUserSubmissions(user.id, problemId);
      setSubmissions(data);
      
      // Load rubric results from the latest submission if available
      if (data.length > 0 && data[0].rubric_results) {
        setRubricResults(data[0].rubric_results);
        setTotalMarks(data[0].total_marks || null);
      }
    } catch (error) {
      console.error('Error fetching submissions:', error);
    }
  };

  const checkIfAssigned = async () => {
    if (!user || !problemId) return;
    try {
      const assignmentData = await codeMasterApi.checkAssignment(problemId, user.id);
      console.log('Assignment check result:', assignmentData);
      if (assignmentData) {
        setAssignment(assignmentData);
        setIsAssignedProblem(true);
        console.log('Problem is assigned! Assignment ID:', (assignmentData as any)?.id);
      } else {
        setIsAssignedProblem(false);
        console.log('Problem is NOT assigned (practice mode)');
      }
    } catch (error) {
      console.error('Error checking assignment:', error);
      setIsAssignedProblem(false);
    }
  };

  const handleRun = async () => {
    if (!code.trim()) {
      toast({
        title: 'Error',
        description: 'Please write code first',
        variant: 'destructive'
      });
      return;
    }

    setIsRunning(true);
    setOutput('');
    setActiveTab('output');

    // Check if API key is configured
    const apiKey = import.meta.env.VITE_JUDGE0_API_KEY;
    if (!apiKey || apiKey === 'your_judge0_api_key_here') {
      setOutput('⚠️ Judge0 API Key Not Configured\n\nTo run code, you need to:\n1. Get a free API key from https://rapidapi.com/judge0-official/api/judge0-ce\n2. Add it to your .env file as VITE_JUDGE0_API_KEY=your_actual_key\n3. Restart the development server\n\nFor now, you can still submit your code for grading.');
      setIsRunning(false);
      toast({
        title: 'API Key Required',
        description: 'Please configure Judge0 API key to run code',
        variant: 'destructive'
      });
      return;
    }

    try {
      // Call Judge0 API to execute code
      const response = await fetch('https://judge0-ce.p.rapidapi.com/submissions?base64_encoded=false&wait=true', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-RapidAPI-Key': apiKey,
          'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com'
        },
        body: JSON.stringify({
          source_code: code,
          language_id: LANGUAGE_IDS[language],
          stdin: customInput
        })
      });

      const result = await response.json();
      
      console.log('Judge0 Response:', result); // Debug log
      
      // Check for API subscription error
      if (result.message && result.message.includes('subscribed')) {
        setOutput('⚠️ API Subscription Error\n\nThe Judge0 API key is not valid or not subscribed.\n\nPlease:\n1. Visit https://rapidapi.com/judge0-official/api/judge0-ce\n2. Subscribe to the free plan\n3. Copy your API key\n4. Update VITE_JUDGE0_API_KEY in .env file\n\nYou can still submit your code for teacher grading.');
        toast({
          title: 'API Subscription Required',
          description: 'Please subscribe to Judge0 API on RapidAPI',
          variant: 'destructive'
        });
        return;
      }
      
      // Handle different status codes
      if (result.status?.id === 3) {
        // Accepted - successful execution
        if (result.stdout) {
          setOutput(result.stdout);
        } else {
          setOutput('✅ Code executed successfully!\n\nNo output was produced. Make sure your code prints something to see output.');
        }
      } else if (result.status?.id === 6) {
        // Compilation Error
        setOutput(`❌ Compilation Error:\n\n${result.compile_output || 'Unknown compilation error'}`);
      } else if (result.status?.id === 11 || result.status?.id === 12) {
        // Runtime Error
        setOutput(`❌ Runtime Error:\n\n${result.stderr || result.message || 'Unknown runtime error'}`);
      } else if (result.stderr) {
        setOutput(`❌ Error:\n\n${result.stderr}`);
      } else if (result.compile_output) {
        setOutput(`❌ Compilation Error:\n\n${result.compile_output}`);
      } else if (result.message) {
        setOutput(`❌ Error:\n\n${result.message}`);
      } else if (result.stdout) {
        setOutput(result.stdout);
      } else {
        // Show status information if available
        const statusInfo = result.status ? `\nStatus: ${result.status.description}` : '';
        setOutput(`⚠️ No output produced${statusInfo}\n\nYour code ran but didn't print anything. Add print/printf/System.out.println statements to see output.`);
      }
    } catch (error) {
      console.error('Error running code:', error);
      setOutput('❌ Error: Failed to execute code. Please check your internet connection and API configuration.');
      toast({
        title: 'Error',
        description: 'Failed to run code',
        variant: 'destructive'
      });
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!user) {
      toast({
        title: 'Error',
        description: 'Please login to submit',
        variant: 'destructive'
      });
      return;
    }

    if (!code.trim()) {
      toast({
        title: 'Error',
        description: 'Please write code first',
        variant: 'destructive'
      });
      return;
    }

    if (!problem) return;

    // Check if this is an assigned problem and student has already submitted
    if (isAssignedProblem && assignment) {
      try {
        const submissionCheck = await codeMasterApi.checkAssignmentSubmission(
          user.id,
          problem.id,
          assignment.id
        );
        
        if (submissionCheck.has_submitted) {
          toast({
            title: 'Already Submitted',
            description: 'You have already submitted this assignment. Assigned problems can only be attempted once.',
            variant: 'destructive'
          });
          return;
        }
      } catch (error) {
        console.error('Error checking submission:', error);
      }
    }

    // Check if API key is configured
    const apiKey = import.meta.env.VITE_JUDGE0_API_KEY;
    if (!apiKey || apiKey === 'your_judge0_api_key_here') {
      toast({
        title: 'API Key Required',
        description: 'Judge0 API key not configured. Please add it to .env file',
        variant: 'destructive'
      });
      return;
    }

    setIsSubmitting(true);
    setActiveTab('results');
    setTestResults([]);

    try {
      const results = [];
      let passedCount = 0;

      // Run all test cases
      for (const testCase of problem.test_cases) {
        const response = await fetch('https://judge0-ce.p.rapidapi.com/submissions?base64_encoded=false&wait=true', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-RapidAPI-Key': apiKey,
            'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com'
          },
          body: JSON.stringify({
            source_code: code,
            language_id: LANGUAGE_IDS[language],
            stdin: testCase.input
          })
        });

        const result = await response.json();
        
        // Check for API subscription error
        if (result.message && result.message.includes('subscribed')) {
          toast({
            title: 'API Subscription Required',
            description: 'Please subscribe to Judge0 API on RapidAPI',
            variant: 'destructive'
          });
          setIsSubmitting(false);
          return;
        }

        const actualOutput = (result.stdout || '').trim();
        const expectedOutput = testCase.output.trim();
        const passed = actualOutput === expectedOutput;

        if (passed) passedCount++;

        results.push({
          input: testCase.input,
          expected: expectedOutput,
          actual: actualOutput,
          passed,
          error: result.stderr || result.compile_output,
          executionTime: result.time,
          memory: result.memory
        });
      }

      setTestResults(results);

      // Calculate score
      const score = Math.round((passedCount / problem.test_cases.length) * 100);

      // Determine status
      let status: CodeSubmission['status'] = 'Wrong Answer';
      if (passedCount === problem.test_cases.length) {
        status = 'Accepted';
      } else if (results.some(r => r.error)) {
        status = results.some(r => r.error?.includes('Compilation')) ? 'Compilation Error' : 'Runtime Error';
      }

      // Evaluate against rubric if this is an assigned problem with rubric
      let rubricResults = null;
      let totalMarks = null;
      console.log('Checking rubric evaluation conditions:', {
        isAssignedProblem,
        hasAssignment: !!assignment,
        hasRubric: assignment?.rubric && assignment.rubric.length > 0,
        rubric: assignment?.rubric
      });
      
      if (isAssignedProblem && assignment?.rubric && assignment.rubric.length > 0) {
        try {
          console.log('Evaluating code against rubric...');
          const evaluation = await codeMasterApi.evaluateCodeRubric(code, assignment.rubric);
          console.log('Rubric evaluation result:', evaluation);
          rubricResults = evaluation.criteria || evaluation.results || [];
          totalMarks = evaluation.total_marks;
          console.log('Parsed rubric results:', { rubricResults, totalMarks });
          // Set state for display
          setRubricResults(rubricResults);
          setTotalMarks(totalMarks);
        } catch (error) {
          console.error('Error evaluating rubric:', error);
        }
      } else {
        console.log('Skipping rubric evaluation - conditions not met');
      }

      // Save submission
      console.log('Saving submission with:', {
        problem_id: problem.id,
        user_id: user.id,
        assignment_id: isAssignedProblem ? assignment?.id : null,
        is_practice: !isAssignedProblem,
        rubric_results: rubricResults,
        total_marks: totalMarks,
        isAssignedProblem,
        assignment
      });
      
      await codeMasterApi.submitSolution({
        problem_id: problem.id,
        user_id: user.id,
        language,
        code,
        status,
        test_results: results,
        passed_tests: passedCount,
        total_tests: problem.test_cases.length,
        assignment_id: isAssignedProblem ? assignment?.id : null,
        is_practice: !isAssignedProblem,
        rubric_results: rubricResults,
        total_marks: totalMarks
      });

      // Refresh submissions
      fetchSubmissions();

      // Show appropriate message
      if (rubricResults && totalMarks !== null) {
        const maxMarks = assignment.max_marks || 100;
        const isPerfect = status === 'Accepted' && totalMarks === maxMarks;
        toast({
          title: isPerfect ? '🎉 Perfect Score!' : 'Submission Recorded',
          description: isPerfect 
            ? `All test cases passed! Marks: ${totalMarks}/${maxMarks}` 
            : `Test Cases: ${passedCount}/${problem.test_cases.length} | Step-by-Step Marks: ${totalMarks}/${maxMarks}`,
          duration: 5000,
          variant: isPerfect ? 'default' : undefined
        });
      } else if (status === 'Accepted') {
        toast({
          title: '🎉 Congratulations!',
          description: `All test cases passed! Score: ${score}/100`,
          duration: 5000
        });
      } else {
        toast({
          title: 'Submission Recorded',
          description: `${passedCount}/${problem.test_cases.length} test cases passed | Score: ${score}/100`,
          variant: 'destructive'
        });
      }

      // Refresh submissions
      fetchSubmissions();
    } catch (error) {
      console.error('Error submitting code:', error);
      toast({
        title: 'Error',
        description: 'Failed to submit code',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'Easy':
        return 'default';
      case 'Medium':
        return 'secondary';
      case 'Hard':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Code2 className="w-12 h-12 mx-auto mb-4 animate-pulse text-primary" />
          <p className="text-muted-foreground">Loading problem...</p>
        </div>
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Problem not found</p>
        <Button onClick={() => navigate('/codemaster')} className="mt-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Problems
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate('/codemaster')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Problems
        </Button>
        <div className="flex items-center gap-2">
          <Badge variant={getDifficultyColor(problem.difficulty)}>
            {problem.difficulty}
          </Badge>
          <Badge variant="outline">{problem.category}</Badge>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 h-[calc(100vh-200px)]">
        {/* Left Panel - Problem Description */}
        <Card className="overflow-auto">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-muted-foreground">#{problem.problem_number}</span>
              {problem.title}
              {isAssignedProblem && (
                <Badge className="bg-primary text-primary-foreground">
                  📝 Assigned Problem - Score will be sent to teacher
                </Badge>
              )}
            </CardTitle>
            <CardDescription>
              <div className="flex flex-wrap gap-2 mt-2">
                {problem.tags.map(tag => (
                  <Badge key={tag} variant="secondary" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">Description</h3>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {problem.description}
              </p>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Input Format</h3>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {problem.input_format}
              </p>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Output Format</h3>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {problem.output_format}
              </p>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Constraints</h3>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {problem.constraints}
              </p>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Examples</h3>
              {problem.examples.map((example, idx) => (
                <div key={idx} className="mb-4 p-3 bg-muted rounded-lg">
                  <p className="text-sm font-medium mb-1">Example {idx + 1}:</p>
                  <div className="space-y-2">
                    <div>
                      <p className="text-xs text-muted-foreground">Input:</p>
                      <pre className="text-sm bg-background p-2 rounded mt-1">
                        {example.input}
                      </pre>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Output:</p>
                      <pre className="text-sm bg-background p-2 rounded mt-1">
                        {example.output}
                      </pre>
                    </div>
                    {example.explanation && (
                      <div>
                        <p className="text-xs text-muted-foreground">Explanation:</p>
                        <p className="text-sm mt-1">{example.explanation}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Right Panel - Code Editor */}
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Code Editor</CardTitle>
                <Select value={language} onValueChange={(val) => setLanguage(val as any)}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="c">C</SelectItem>
                    <SelectItem value="cpp">C++</SelectItem>
                    <SelectItem value="java">Java</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Editor
                height="400px"
                language={language === 'cpp' ? 'cpp' : language}
                value={code}
                onChange={(value) => setCode(value || '')}
                theme="vs-dark"
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  lineNumbers: 'on',
                  scrollBeyondLastLine: false,
                  automaticLayout: true
                }}
              />
            </CardContent>
          </Card>

          <div className="flex gap-2">
            <Button
              onClick={handleRun}
              disabled={isRunning || isSubmitting}
              variant="outline"
              className="flex-1"
            >
              {isRunning ? (
                <>
                  <Clock className="w-4 h-4 mr-2 animate-spin" />
                  Running...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Run Code
                </>
              )}
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isRunning || isSubmitting}
              className="flex-1"
            >
              {isSubmitting ? (
                <>
                  <Clock className="w-4 h-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Submit
                </>
              )}
            </Button>
          </div>

          <Card className="flex-1 overflow-auto">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <CardHeader className="pb-3">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="description">Input</TabsTrigger>
                  <TabsTrigger value="output">Output</TabsTrigger>
                  <TabsTrigger value="results">Results</TabsTrigger>
                </TabsList>
              </CardHeader>
              <CardContent>
                <TabsContent value="description" className="mt-0">
                  <Textarea
                    placeholder="Enter custom input for testing..."
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    className="min-h-[200px] font-mono text-sm"
                  />
                </TabsContent>
                <TabsContent value="output" className="mt-0">
                  <div className="min-h-[200px]">
                    {output ? (
                      <pre className={`p-4 rounded-lg text-sm font-mono whitespace-pre-wrap ${
                        output.includes('❌') || output.includes('Error') || output.includes('error')
                          ? 'bg-red-50 border border-red-200 text-red-900 dark:bg-red-950 dark:border-red-800 dark:text-red-100'
                          : output.includes('✅')
                          ? 'bg-green-50 border border-green-200 text-green-900 dark:bg-green-950 dark:border-green-800 dark:text-green-100'
                          : output.includes('⚠️')
                          ? 'bg-yellow-50 border border-yellow-200 text-yellow-900 dark:bg-yellow-950 dark:border-yellow-800 dark:text-yellow-100'
                          : 'bg-muted'
                      }`}>
                        {output}
                      </pre>
                    ) : (
                      <div className="p-4 text-sm text-muted-foreground text-center">
                        {isRunning ? 'Running code...' : 'Run code to see output...'}
                      </div>
                    )}
                  </div>
                </TabsContent>
                <TabsContent value="results" className="mt-0 space-y-3">
                  {testResults.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">
                      Submit your code to see test results...
                    </p>
                  ) : (
                    <>
                      {/* Debug Info - Remove after testing */}
                      {process.env.NODE_ENV === 'development' && (
                        <div className="p-2 bg-muted rounded text-xs">
                          <div>isAssignedProblem: {String(isAssignedProblem)}</div>
                          <div>hasAssignment: {String(!!assignment)}</div>
                          <div>hasRubric: {String(assignment?.rubric && assignment.rubric.length > 0)}</div>
                          <div>rubricResults.length: {rubricResults.length}</div>
                          <div>totalMarks: {String(totalMarks)}</div>
                        </div>
                      )}

                      {/* Rubric Results - Show FIRST for prominence */}
                      {rubricResults.length > 0 && totalMarks !== null && (
                        <Card className="border-2 border-primary">
                          <CardHeader>
                            <CardTitle className="text-xl font-bold">
                              Steps:
                            </CardTitle>
                            <CardDescription>
                              Step-by-step evaluation of your code
                            </CardDescription>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            {rubricResults.map((result: any, idx: number) => (
                              <div
                                key={idx}
                                className="space-y-1"
                              >
                                <div className={`text-base font-medium ${
                                  result.met ? 'text-foreground' : 'text-muted-foreground'
                                }`}>
                                  <span className="font-bold">Step {idx + 1}:</span>{' '}
                                  {result.criterion}{' '}
                                  <span className="text-sm">
                                    ({result.type === 'keyword' ? 'code-contains' : result.type || 'code-contains'})
                                  </span>
                                  {' – '}
                                  <span className={`font-bold ${
                                    result.met ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                                  }`}>
                                    Marks: {result.marks}
                                  </span>
                                </div>
                              </div>
                            ))}
                            <div className="pt-3 mt-3 border-t">
                              <div className="text-lg font-bold text-primary">
                                Total Marks: {totalMarks}/{assignment?.max_marks || 100}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {/* Test Results Summary */}
                      <div className={`p-4 rounded-lg border-2 text-center ${
                        testResults.every(r => r.passed)
                          ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-300 dark:from-green-950 dark:to-emerald-950 dark:border-green-700'
                          : 'bg-muted border-border'
                      }`}>
                        {testResults.every(r => r.passed) ? (
                          <div className="space-y-2">
                            <div className="text-4xl">🎉</div>
                            <div className="text-2xl font-bold text-green-700 dark:text-green-400">
                              Congratulations!
                            </div>
                            <div className="text-lg font-semibold">
                              All test cases passed!
                            </div>
                            <div className="text-3xl font-bold text-green-600 dark:text-green-500">
                              Score: {Math.round((testResults.filter(r => r.passed).length / testResults.length) * 100)}/100
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="text-lg font-semibold">
                              Test Results
                            </div>
                            <div className="text-2xl font-bold">
                              Score: {Math.round((testResults.filter(r => r.passed).length / testResults.length) * 100)}/100
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {testResults.filter(r => r.passed).length}/{testResults.length} test cases passed
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Test Cases */}
                      {testResults.map((result, idx) => (
                        <div
                          key={idx}
                          className={`p-3 rounded-lg border-2 ${
                            result.passed
                              ? 'bg-green-50 border-green-300 dark:bg-green-950 dark:border-green-700'
                              : 'bg-red-50 border-red-300 dark:bg-red-950 dark:border-red-700'
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-2">
                            {result.passed ? (
                              <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400" />
                            ) : (
                              <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                            )}
                            <span className={`font-semibold ${
                              result.passed ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'
                            }`}>
                              Test Case {idx + 1} {result.passed ? '✓ Passed' : '✗ Failed'}
                            </span>
                          </div>
                          {!result.passed && (
                            <div className="text-sm space-y-2 ml-7">
                              {result.error && (
                                <div>
                                  <span className="font-medium text-red-700 dark:text-red-300">Error:</span>
                                  <pre className="bg-red-100 dark:bg-red-900 p-2 rounded mt-1 text-red-900 dark:text-red-100 border border-red-300 dark:border-red-700">
                                    {result.error}
                                  </pre>
                                </div>
                              )}
                              <div>
                                <span className="font-medium text-muted-foreground">Expected Output:</span>
                                <pre className="bg-background p-2 rounded mt-1 border">
                                  {result.expected}
                                </pre>
                              </div>
                              <div>
                                <span className="font-medium text-muted-foreground">Your Output:</span>
                                <pre className="bg-background p-2 rounded mt-1 border">
                                  {result.actual || 'No output'}
                                </pre>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </>
                  )}
                </TabsContent>
              </CardContent>
            </Tabs>
          </Card>
        </div>
      </div>
    </div>
  );
}
