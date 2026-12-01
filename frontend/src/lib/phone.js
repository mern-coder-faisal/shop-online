// Bangladesh phone helpers — all operators, 11-digit 01XXXXXXXXX format
export const OPERATORS = {
  '013': 'Grameenphone',
  '017': 'Grameenphone',
  '014': 'Banglalink',
  '019': 'Banglalink',
  '015': 'Teletalk',
  '016': 'Robi',
  '018': 'Robi',
  '012': 'Citycell',
}

// digits only, max 11 chars — +, spaces, letters automatically removed
export const cleanPhone = (v) => String(v || '').replace(/\D/g, '').slice(0, 11)

// Valid BD mobile: 01 + [3-9] + 8 digits = 11 total
export const isValidBDPhone = (d) => /^01[3-9]\d{8}$/.test(d)

export const getOperator = (d) => OPERATORS[d.slice(0, 3)] || ''
