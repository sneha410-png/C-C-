export type UserRole = 'student' | 'teacher';

export interface Profile {
  id: string;
  email: string | null;
  username: string | null;
  full_name: string | null;
  role: UserRole;
  avatar_url: string | null;
  created_at: string;
}

export interface Unit {
  id: string;
  teacher_id: string;
  name: string;
  description: string | null;
  code: string;
  created_at: string;
}

export interface StudentEnrollment {
  id: string;
  student_id: string;
  unit_id: string;
  enrolled_at: string;
}

export interface StudyMaterial {
  id: string;
  title: string;
  description: string | null;
  file_url: string;
  file_type: string;
  uploaded_by: string;
  unit_id: string | null;
  language: string;
  unit: number;
  created_at: string;
}

export interface LineMark {
  line: number;
  marks: number;
  maxMarks: number;
  feedback?: string;
}

export interface LineMarksData {
  lines: LineMark[];
  totalMarks: number;
  maxMarks: number;
}

export interface Assignment {
  id: string;
  title: string;
  description: string | null;
  deadline: string;
  max_marks: number;
  created_by: string;
  unit_id: string | null;
  language: string;
  unit: number;
  teacher_answer: string | null;
  created_at: string;
}

export interface Submission {
  id: string;
  assignment_id: string;
  student_id: string;
  content: string;
  file_url: string | null;
  marks: number | null;
  feedback: string | null;
  line_marks: LineMarksData | null;
  similarity_score: number | null;
  submitted_at: string;
}

export interface Quiz {
  id: string;
  title: string;
  description: string | null;
  time_limit: number;
  created_by: string;
  unit_id: string | null;
  created_at: string;
}

export interface QuizQuestion {
  id: string;
  quiz_id: string;
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: string;
  order_num: number;
}

export interface QuizAttempt {
  id: string;
  quiz_id: string;
  student_id: string;
  answers: Record<string, string>;
  score: number;
  total_questions: number;
  completed_at: string;
}

export interface CodingProblem {
  id: string;
  title: string;
  description: string;
  input_format: string;
  output_format: string;
  expected_output: string | null;
  constraints: string | null;
  sample_input: string;
  sample_output: string;
  test_cases: Array<{ input: string; output: string }>;
  difficulty: 'easy' | 'medium' | 'hard';
  created_by: string;
  unit_id: string | null;
  language: string;
  unit: number;
  solution: string | null;
  solution_language: 'c' | 'cpp' | null;
  created_at: string;
}

export interface CodingSubmission {
  id: string;
  problem_id: string;
  student_id: string;
  code: string;
  language: 'c' | 'cpp';
  actual_output: string | null;
  auto_marks: number;
  status: 'pending' | 'accepted' | 'wrong_answer' | 'error';
  similarity_percentage: number;
  matched_lines: number;
  total_reference_lines: number;
  submitted_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  created_by: string;
  unit_id: string | null;
  recipient_type: 'all' | 'students' | 'teachers' | 'specific';
  recipient_id: string | null;
  created_at: string;
}

export interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  read: boolean;
  created_at: string;
}

export interface Feedback {
  id: string;
  name: string;
  email: string;
  rating: number;
  feedback_text: string;
  suggestions: string | null;
  created_at: string;
}

export interface AssignedProblem {
  id: string;
  problem_id: string;
  assigned_by: string;
  assigned_to: string | null;
  assigned_at: string;
  due_date: string | null;
}

export interface StudentScore {
  assignment_id: string;
  problem_id: string;
  problem_title: string;
  difficulty: 'easy' | 'medium' | 'hard';
  assigned_by: string;
  teacher_name: string | null;
  assigned_to: string | null;
  student_name: string | null;
  assigned_at: string;
  submission_id: string | null;
  marks: number | null;
  max_marks: number | null;
  auto_marks: number | null;
  status: string | null;
  submitted_at: string | null;
  completion_status: 'Not Submitted' | 'Completed' | 'Attempted';
}

export interface AssignmentWithSubmission extends Assignment {
  submission?: Submission;
}

export interface QuizWithQuestions extends Quiz {
  questions?: QuizQuestion[];
}

export interface MessageWithProfile extends Message {
  sender?: Profile;
  receiver?: Profile;
}

export interface AnnouncementWithProfile extends Announcement {
  profile?: Profile;
}

export interface UnitWithTeacher extends Unit {
  teacher?: Profile;
}

export interface UnitWithEnrollment extends Unit {
  teacher?: Profile;
  isEnrolled?: boolean;
}

// CodeMaster Platform Types
export interface CodeProblem {
  id: string;
  problem_number: number;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  category: string;
  tags: string[];
  description: string;
  input_format: string;
  output_format: string;
  constraints: string;
  examples: Array<{ input: string; output: string; explanation?: string }>;
  test_cases: Array<{ input: string; output: string }>;
  solution_template_c?: string;
  solution_template_cpp?: string;
  solution_template_java?: string;
  acceptance_rate: number;
  total_submissions: number;
  total_accepted: number;
  created_at: string;
}

export interface CodeSubmission {
  id: string;
  problem_id: string;
  user_id: string;
  language: 'c' | 'cpp' | 'java';
  code: string;
  status: 'Accepted' | 'Wrong Answer' | 'Runtime Error' | 'Time Limit Exceeded' | 'Compilation Error' | 'Pending';
  test_results: Array<{ input: string; expected: string; actual: string; passed: boolean }>;
  passed_tests: number;
  total_tests: number;
  execution_time?: number;
  memory_used?: number;
  submitted_at: string;
  assignment_id?: string | null;
  teacher_remarks?: string | null;
  is_practice: boolean;
  rubric_results?: RubricResult[];
  total_marks?: number;
  attempt_number?: number;
  profiles?: {
    username: string | null;
    full_name: string | null;
  };
}

export interface UserStats {
  user_id: string;
  total_solved: number;
  easy_solved: number;
  medium_solved: number;
  hard_solved: number;
  total_submissions: number;
  acceptance_rate: number;
  ranking?: number;
  last_submission_at?: string;
  updated_at: string;
}

export interface RubricCriterion {
  criterion: string;
  keywords: string[];
  marks: number;
  type: 'keyword' | 'regex';
}

export interface RubricResult {
  criterion: string;
  met: boolean;
  marks: number;
  max_marks: number;
  type?: 'keyword' | 'regex';
}

export interface ProblemAssignment {
  id: string;
  problem_id: string;
  assigned_by: string;
  assigned_to?: string;
  assigned_at: string;
  due_date?: string;
  status: 'pending' | 'submitted' | 'completed';
  score?: number;
  completed_at?: string;
  code_problems?: CodeProblem;
  unit?: number;
  language?: string;
  rubric?: RubricCriterion[];
  max_marks?: number;
}

export interface UserRanking {
  user_id: string;
  username: string;
  full_name?: string;
  total_solved: number;
  easy_solved: number;
  medium_solved: number;
  hard_solved: number;
  acceptance_rate: number;
  rank: number;
}

export interface CodeProblemWithStats extends CodeProblem {
  solved_by?: number;
  is_solved?: boolean;
  is_assigned?: boolean;
}
