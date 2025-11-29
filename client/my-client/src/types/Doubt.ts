export type Subject = "Maths" | "Science" | "English" | "Social Science";

export interface Reply {
  id: string;
  message: string;
  repliedBy: string;
  createdAt: string;
}

export interface Doubt {
  id: string;
  title: string;
  description: string;
  subject: Subject;
  createdBy: string;
  replies: Reply[];
  resolved: boolean;
  createdAt: string;
}

export interface CreateDoubtRequest {
  title: string;
  description: string;
  subject: Subject;
  createdBy: string;
}

export interface CreateReplyRequest {
  message: string;
  repliedBy: string;
}

export interface ResolveDoubtRequest {
  resolvedBy: string;
}