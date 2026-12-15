import { employeeRecords, sameBranch } from './employeeDirectory.js';
import { validateSession } from './auth.js';
import { ROLE, employeeForId, canAccessPage, workspaceForRole } from './workspaces.js';

// The bank structure remains available even before directory records are supplied.
export const bankStructure = {
  Aurora: ['IT / Technology', 'Data Analysts', 'Contact Center'],
  Diligent: ['Processing', 'Anti-Fraud'],
  'Head Office': ['Treasury', 'Payments', 'Credit Department', 'SME Banking', 'Corporate Marketing', 'Retail Marketing', 'Branch Legal Department'],
  Liverpool: ['Compliance', 'Information Security', 'Risk Management', 'HR', 'Business Transformation', 'Online Lending'],
  'Branch Network': ['Marketing'],
};

export function directoryEmployees(session, records = employeeRecords) {
  const valid = validateSession(session);
  if (!valid || !canAccessPage(workspaceForRole(valid.role), 'map')) return [];
  // The directory contains organizational details only. Learning, diary and
  // mentorship records remain in their separately authorized views.
  return records.filter(p => p.division && p.department && !p.workspaceRole && (valid.role !== ROLE.DIRECTOR || sameBranch(p, employeeForId(valid.employeeId)))).map(p => ({
    id: p.id, firstName: p.firstName, lastName: p.lastName, position: p.position,
    division: p.division, department: p.department, branch: p.branch, region: p.region,
    managerId: p.managerId, avatar: p.avatar, responsibilities: p.responsibilities,
    contactTopics: p.contactTopics || [], contactInformation: p.contactInformation,
    systemRole: p.systemRole, mentorshipStatus: p.mentorshipStatus, isPlaceholder: p.isPlaceholder,
  }));
}

export function organizationStructure(employees, branchScoped = false) {
  const structure = branchScoped ? {} : Object.fromEntries(Object.entries(bankStructure).map(([division, departments]) => [division, [...departments]]));
  for (const { division, department } of employees) {
    if (!division || !department) continue;
    if (!Object.hasOwn(structure, division)) structure[division] = [];
    if (!structure[division].includes(department)) structure[division].push(department);
  }
  return structure;
}
