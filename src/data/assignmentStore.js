export const ASSIGNMENT_KEY = 'mentorup-demo-mentorship-assignments-v1';

// Accept the original ID-only format so existing prototype assignments survive.
export function readAssignmentState(storage) {
  try {
    const value = JSON.parse(storage.getItem(ASSIGNMENT_KEY) || '{}');
    if (!value || typeof value !== 'object' || Array.isArray(value)) return { overrides: {}, audit: [] };
    return value.overrides ? { overrides: value.overrides, audit: Array.isArray(value.audit) ? value.audit : [] }
      : { overrides: value, audit: [] };
  } catch { return { overrides: {}, audit: [] }; }
}
export const assignmentMentor = value => typeof value === 'object' && value !== null ? value.mentorId : value;
