const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

// SM-2-inspired scheduler. Rating describes recall quality, not card difficulty.
export function scheduleReview(card, rating, now = new Date()) {
  if (!['again', 'hard', 'good', 'easy'].includes(rating)) throw new Error('Invalid review rating');
  let easeFactor = Number(card.easeFactor ?? 2.5);
  let interval = Number(card.interval ?? 0);
  let repetitions = Number(card.repetitionCount ?? 0);
  let state = card.state ?? 'new';
  let lapseCount = Number(card.lapseCount ?? 0);

  if (rating === 'again') {
    repetitions = 0;
    interval = 0.00694; // approximately 10 minutes, stored as days
    easeFactor = clamp(easeFactor - 0.20, 1.3, 3.5);
    lapseCount += 1;
    state = 'relearning';
  } else {
    if (rating === 'hard') {
      interval = repetitions === 0 ? 1 : Math.max(1, interval * 1.2);
      easeFactor = clamp(easeFactor - 0.15, 1.3, 3.5);
    } else if (rating === 'good') {
      interval = repetitions === 0 ? 1 : repetitions === 1 ? 3 : interval * easeFactor;
      repetitions += 1;
    } else {
      interval = repetitions === 0 ? 2 : repetitions === 1 ? 4 : interval * easeFactor * 1.3;
      easeFactor = clamp(easeFactor + 0.15, 1.3, 3.5);
      repetitions += 1;
    }
    interval = clamp(interval, 1 / 144, 365);
    state = 'review';
  }
  const dueDate = new Date(now.getTime() + interval * 86400000);
  return { easeFactor, interval, repetitionCount: repetitions, dueDate, state, lapseCount };
}
