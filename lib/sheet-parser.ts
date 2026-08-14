export interface ParsedParticipantRow {
  name: string;
  mobile: string;
  email: string;
  organization: string;
  designation: string;
  rawTokens: string[];
  customFields?: any;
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

  // 1. Split raw text by Tab (\t)
  const tokens = input.split('\t').map((t) => t.trim());

  // Check if it's the header row
  const firstTokenLower = tokens[0]?.toLowerCase();
  if (firstTokenLower === 'timestamp' || firstTokenLower?.includes('regtype')) {
    return {
      name: '',
      mobile: '',
      email: '',
      organization: '',
      designation: '',
      rawTokens: tokens,
    };
  }

  // 2. If it matches the user's specific 17-column format (or at least index up to email)
  // Columns:
  // 0: Timestamp, 1: regType, 2: name, 3: designation, 4: institution, 5: phone
  // 6: state, 7: district, 8: email, 9: linkedin, 10: facebook, 11: instagram
  // 12: category, 13: tier, 14: dietary, 15: utr, 16: totalAmount
  if (tokens.length >= 6 && (tokens.length >= 9 || tokens[5].replace(/[^\d+]/g, '').length >= 5)) {
    const name = tokens[2] || '';
    const designation = tokens[3] || '';
    const organization = tokens[4] || ''; // institution
    const mobile = tokens[5] ? tokens[5].replace(/[^\d+]/g, '') : '';
    const email = tokens.length >= 9 ? tokens[8] || '' : '';

    // Collect all extra columns into customFields
    const customFields: Record<string, any> = {};
    if (tokens[0]) customFields.timestamp = tokens[0];
    if (tokens[1]) customFields.regType = tokens[1];
    if (tokens[6]) customFields.state = tokens[6];
    if (tokens[7]) customFields.district = tokens[7];
    if (tokens[9]) customFields.linkedin = tokens[9];
    if (tokens[10]) customFields.facebook = tokens[10];
    if (tokens[11]) customFields.instagram = tokens[11];
    if (tokens[12]) customFields.category = tokens[12];
    if (tokens[13]) customFields.tier = tokens[13];
    if (tokens[14]) customFields.dietary = tokens[14];
    if (tokens[15]) customFields.utr = tokens[15];
    if (tokens[16]) customFields.totalAmount = tokens[16];

    return {
      name,
      mobile,
      email,
      organization,
      designation,
      rawTokens: tokens,
      customFields,
    };
  }

  // 3. Fallback Heuristic Parser for other formats
  let commaTokens = input.includes(',') ? input.split(',').map((t) => t.trim()) : [];
  let spaceTokens = input.split(/\s{2,}/).map((t) => t.trim());
  let fallbackTokens = tokens.length > 1 ? tokens : (commaTokens.length > 1 ? commaTokens : spaceTokens).filter((t) => t.length > 0);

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
    'developer', 'engineer', 'manager', 'lead', 'director', 'vp', 'ceo', 'cto',
    'coo', 'founder', 'president', 'intern', 'student', 'analyst', 'consultant',
    'architect', 'designer', 'head', 'executive', 'officer'
  ];

  for (const token of fallbackTokens) {
    if (!email && emailPattern.test(token)) {
      email = token;
    } else if (!mobile && (phonePattern.test(token) || (token.replace(/[\s+-]/g, '').length >= 10 && /^\+?[\d\s-+]+$/.test(token)))) {
      mobile = token.replace(/[^\d+]/g, '');
    } else {
      remainingTokens.push(token);
    }
  }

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

  if (unused.length > 0) {
    name = unused[0];
  }
  if (unused.length > 1) {
    organization = unused[1];
  }
  if (unused.length > 2 && !designation) {
    designation = unused[2];
  }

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
    rawTokens: fallbackTokens,
  };
}
