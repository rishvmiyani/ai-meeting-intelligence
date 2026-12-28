export type ApprovalStatus = 'ai_draft' | 'human_approved';

export interface EvidenceLink {
  transcriptQuote: string;
  timestamp: string;
  speaker?: string;
}

export interface DiscussionItem {
  id: string;
  topic: string;
  questionBy: string;
  question: string;
  problem?: string;
  rootCause?: string;
  resolution?: string;
  status: 'open' | 'resolved';
  approvalStatus: ApprovalStatus;
  evidence: EvidenceLink;
}

export interface DecisionItem {
  id: string;
  title: string;
  approvedBy?: string;
  approvalStatus: ApprovalStatus;
  evidence: EvidenceLink;
}

export interface TaskItem {
  id: string;
  title: string;
  assignee: string;
  assignedBy?: string;
  dueDate?: string;
  status: 'pending' | 'in_progress' | 'completed';
  approvalStatus: ApprovalStatus;
  evidence: EvidenceLink;
}

export interface PersonBreakdown {
  id: string;
  personName: string;
  role?: string;
  questionRaised: string;
  solutionGiven: string;
  taskAssigned: string;
  confidence?: number;
}

export interface MeetingIntelligenceReport {
  meetingId: string;
  discussions: DiscussionItem[];
  decisions: DecisionItem[];
  tasks: TaskItem[];
  personBreakdowns?: PersonBreakdown[];
  publishedAt?: string;
}
