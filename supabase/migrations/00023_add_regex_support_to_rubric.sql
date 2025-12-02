/*
# Add Regex Support to Rubric Evaluation

## Plain English Explanation
This migration enhances the rubric evaluation system to support regex pattern matching in addition to keyword matching.

## Changes
1. Update `evaluate_code_rubric` function to support both 'keyword' and 'regex' evaluation types
2. For 'keyword' type: Check if keywords exist in code (case-insensitive)
3. For 'regex' type: Use regex pattern matching for more advanced code analysis

## Notes
- Regex patterns allow for more sophisticated code evaluation
- Teachers can now check for complex patterns like function signatures, control structures, etc.
*/

-- Update the evaluate_code_rubric function to support regex
CREATE OR REPLACE FUNCTION evaluate_code_rubric(
  p_code text,
  p_rubric jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_results jsonb := '[]'::jsonb;
  v_criterion jsonb;
  v_keyword text;
  v_met boolean;
  v_code_lower text;
  v_total_marks integer := 0;
  v_type text;
BEGIN
  -- Convert code to lowercase for case-insensitive matching
  v_code_lower := LOWER(p_code);
  
  -- Iterate through each rubric criterion
  FOR v_criterion IN SELECT * FROM jsonb_array_elements(p_rubric)
  LOOP
    v_met := false;
    v_type := COALESCE(v_criterion->>'type', 'keyword');
    
    -- Check based on evaluation type
    IF v_type = 'keyword' THEN
      -- Check if ALL keywords exist in the code (case-insensitive)
      v_met := true;
      FOR v_keyword IN SELECT * FROM jsonb_array_elements_text(v_criterion->'keywords')
      LOOP
        IF v_code_lower NOT LIKE '%' || LOWER(v_keyword) || '%' THEN
          v_met := false;
          EXIT;
        END IF;
      END LOOP;
    ELSIF v_type = 'regex' THEN
      -- Check if ANY regex pattern matches the code
      FOR v_keyword IN SELECT * FROM jsonb_array_elements_text(v_criterion->'keywords')
      LOOP
        IF p_code ~ v_keyword THEN
          v_met := true;
          EXIT;
        END IF;
      END LOOP;
    END IF;
    
    -- Add result
    v_results := v_results || jsonb_build_object(
      'criterion', v_criterion->>'criterion',
      'met', v_met,
      'marks', CASE WHEN v_met THEN (v_criterion->>'marks')::integer ELSE 0 END,
      'max_marks', (v_criterion->>'marks')::integer,
      'type', v_type
    );
    
    -- Add to total if met
    IF v_met THEN
      v_total_marks := v_total_marks + (v_criterion->>'marks')::integer;
    END IF;
  END LOOP;
  
  -- Return results with total
  RETURN jsonb_build_object(
    'criteria', v_results,
    'total_marks', v_total_marks
  );
END;
$$;
