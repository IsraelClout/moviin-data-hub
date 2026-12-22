export const reviewStatuses = ['new', 'reviewing', 'resolved'];

export function reviewEntry(status, note = '') {
  if (!reviewStatuses.includes(status)) throw new Error('Choose a valid review status.');
  const text = String(note).trim();
  if (text.length > 1000) throw new Error('Review notes must be 1,000 characters or fewer.');
  return { status, note: text };
}
