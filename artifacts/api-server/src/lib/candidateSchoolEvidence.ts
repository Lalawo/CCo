export type CandidateProvenanceAudit = {
  schoolId: number | null;
  entityType: string;
  entityId: string;
  action: string;
};

export type CandidateSchoolRelation = {
  schoolId: number;
  candidateId: string;
};

export type CandidateAssociationEvidence = {
  schoolId: number;
  candidateId: string;
  role: string;
  creationAudits: readonly CandidateProvenanceAudit[];
  existingRelations: readonly CandidateSchoolRelation[];
};

/**
 * Proves only evidence that existed before the application being created.
 * Platform admins have intentional global access; ordinary school roles need
 * candidate-creation provenance or a relation already scoped to this school.
 */
export function hasCandidateSchoolEvidence(evidence: CandidateAssociationEvidence): boolean {
  const { schoolId, candidateId, role } = evidence;
  if (!Number.isSafeInteger(schoolId) || schoolId <= 0 || !candidateId) return false;

  if (role === "SYSTEM_ADMIN" || role === "SUPER_ADMIN") return true;
  if (role !== "SCHOOL_ADMIN" && role !== "ADMISSION_OFFICER") return false;

  const createdForSchool = evidence.creationAudits.some((audit) =>
    audit.schoolId === schoolId &&
    audit.entityType === "candidate" &&
    audit.entityId === candidateId &&
    audit.action === "created"
  );
  const alreadyRelatedToSchool = evidence.existingRelations.some((relation) =>
    relation.schoolId === schoolId && relation.candidateId === candidateId
  );
  return createdForSchool || alreadyRelatedToSchool;
}