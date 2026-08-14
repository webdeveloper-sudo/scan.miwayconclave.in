export interface ParsedParticipantRow {
  name: string;
  mobile: string;
  email: string;
  organization: string;
  designation: string;
  rawTokens: string[];
}

export function parseGoogleSheetRow(input: string): ParsedParticipantRow {
  if (!input || !input.trim()) {
    return {
      name: '',
      mobile: '',
      email: '',
      organization: '',
      designation: '',
      rawTokens: [],
    };
  }

  // 1. Split raw text by Tab (\t), pipe (|), or multi-space/comma if TSV isn't standard
  let tokens: string[] = [];

  if (input.includes('\t')) {
    tokens = input.split('\t').map((t) => t.trim());
  } else if (input.includes(',')) {
    tokens = input.split(',').map((t) => t.trim());
  } else {
    tokens = input.split(/\s{2,}/).map((t) => t.trim());
  }

  // Filter out completely empty tokens
  tokens = tokens.filter((t) => t.length > 0);

  let name = '';
  let mobile = '';
  let email = '';
  let organization = '';
  let designation = '';

  const remainingTokens: string[] = [];

  // Regex patterns
  const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  const phonePattern = /^(\+?\d{1,4}[-.\s]?)?\(?\d{3,5}\)?[-.\s]?\d{3,5}[-.\s]?\d{3,5}$/;

  // Known designation keywords
  const designationKeywords = [
    'developer',
    'engineer',
    'manager',
    'lead',
    'director',
    'vp',
    'ceo',
    'cto',
    'coo',
    'founder',
    'president',
    'intern',
    'student',
    'analyst',
    'consultant',
    'architect',
    'designer',
    'head',
    'executive',
    'officer',
  ];

  // 2. First pass: extract Email and Mobile
  for (const token of tokens) {
    if (!email && emailPattern.test(token)) {
      email = token;
    } else if (!mobile && (phonePattern.test(token) || (token.replace(/[\s+-]/g, '').length >= 10 && /^\+?[\d\s-+]+$/.test(token)))) {
      mobile = token.replace(/[^\d+]/g, '');
    } else {
      remainingTokens.push(token);
    }
  }

  // 3. Second pass: identify designation, organization, and name
  const unused: string[] = [];

  for (const token of remainingTokens) {
    const lower = token.toLowerCase();
    const isDesignation = designationKeywords.some((kw) => lower.includes(kw));

    if (!designation && isDesignation) {
      designation = token;
    } else {
      unused.push(token);
    }
  }

  // 4. Position-based heuristics on unused tokens:
  // Usually the first unused token is Name, and second is Organization (or vice versa if 1st is Org)
  if (unused.length > 0) {
    name = unused[0];
  }
  if (unused.length > 1) {
    organization = unused[1];
  }
  if (unused.length > 2 && !designation) {
    designation = unused[2];
  }

  // Sanitization: Ensure Name does not contain pure digits
  if (/^\d+$/.test(name) && unused.length > 1) {
    const temp = name;
    name = unused[1];
    organization = temp;
  }

  return {
    name,
    mobile,
    email,
    organization,
    designation,
    rawTokens: tokens,
  };
}
