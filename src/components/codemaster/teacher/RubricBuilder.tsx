import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2, Award } from 'lucide-react';
import type { RubricCriterion } from '@/types/types';

interface RubricBuilderProps {
  rubric: RubricCriterion[];
  onChange: (rubric: RubricCriterion[]) => void;
}

export default function RubricBuilder({ rubric, onChange }: RubricBuilderProps) {
  const [newCriterion, setNewCriterion] = useState('');
  const [newKeywords, setNewKeywords] = useState('');
  const [newMarks, setNewMarks] = useState('');
  const [evaluationType, setEvaluationType] = useState('keyword');

  const addCriterion = () => {
    if (!newCriterion.trim() || !newKeywords.trim() || !newMarks) return;

    const keywords = newKeywords.split(',').map(k => k.trim()).filter(k => k);
    if (keywords.length === 0) return;

    const criterion: RubricCriterion = {
      criterion: newCriterion.trim(),
      keywords,
      marks: parseInt(newMarks),
      type: evaluationType as 'keyword' | 'regex'
    };

    onChange([...rubric, criterion]);
    setNewCriterion('');
    setNewKeywords('');
    setNewMarks('');
    setEvaluationType('keyword');
  };

  const removeCriterion = (index: number) => {
    onChange(rubric.filter((_, i) => i !== index));
  };

  const totalMarks = rubric.reduce((sum, c) => sum + c.marks, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Award className="w-5 h-5 text-primary" />
          Step-by-Step Marking Rubric
        </CardTitle>
        <CardDescription>
          Define evaluation criteria to automatically grade student code based on specific keywords or patterns
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Existing Criteria */}
        {rubric.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Evaluation Criteria</Label>
              <Badge variant="secondary" className="text-sm">
                Total: {totalMarks} marks
              </Badge>
            </div>
            <div className="space-y-2">
              {rubric.map((criterion, index) => (
                <Card key={index} className="border-2">
                  <CardContent className="p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{criterion.criterion}</span>
                          <Badge variant="outline" className="text-xs">
                            {criterion.type === 'keyword' ? 'code-contains' : criterion.type === 'regex' ? 'code-regex' : 'code-contains'}
                          </Badge>
                          <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100">
                            {criterion.marks} marks
                          </Badge>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {criterion.keywords.map((keyword, i) => (
                            <Badge key={i} variant="outline" className="text-xs">
                              {keyword}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeCriterion(index)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Add New Criterion */}
        <div className="space-y-3 pt-4 border-t">
          <Label>Add New Criterion</Label>
          <div className="space-y-3">
            <div>
              <Label htmlFor="criterion" className="text-sm">
                Criterion Description
              </Label>
              <Input
                id="criterion"
                placeholder="e.g., Uses if statement"
                value={newCriterion}
                onChange={(e) => setNewCriterion(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="keywords" className="text-sm">
                Keywords (comma-separated)
              </Label>
              <Input
                id="keywords"
                placeholder="e.g., if, else if"
                value={newKeywords}
                onChange={(e) => setNewKeywords(e.target.value)}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Code will be checked for these keywords (case-insensitive)
              </p>
            </div>
            <div>
              <Label htmlFor="evaluation-type" className="text-sm">
                Evaluation Type
              </Label>
              <Select value={evaluationType} onValueChange={setEvaluationType}>
                <SelectTrigger id="evaluation-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="keyword">Code Contains (keyword matching)</SelectItem>
                  <SelectItem value="regex">Code Regex (pattern matching)</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                Choose how the code will be evaluated
              </p>
            </div>
            <div>
              <Label htmlFor="marks" className="text-sm">
                Marks
              </Label>
              <Input
                id="marks"
                type="number"
                min="1"
                placeholder="e.g., 10"
                value={newMarks}
                onChange={(e) => setNewMarks(e.target.value)}
              />
            </div>
            <Button onClick={addCriterion} className="w-full">
              <Plus className="w-4 h-4 mr-2" />
              Add Criterion
            </Button>
          </div>
        </div>

        {rubric.length === 0 && (
          <div className="text-center py-6 text-muted-foreground border-2 border-dashed rounded-lg">
            <Award className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p>No criteria added yet</p>
            <p className="text-sm">Add criteria to enable step-by-step marking</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
