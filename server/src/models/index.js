import mongoose from 'mongoose';
const { Schema, model } = mongoose;

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  dailyGoal: { type: Number, default: 30, min: 1, max: 500 },
  preferences: { theme: { type: String, enum: ['dark'], default: 'dark' } }
}, { timestamps: true });

const deckSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, default: '', maxlength: 500 },
  category: { type: String, default: 'General' },
  color: { type: String, default: '#c7f36b' },
  tags: [{ type: String, trim: true }]
}, { timestamps: true });
deckSchema.index({ user: 1, updatedAt: -1 });

const cardSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  deck: { type: Schema.Types.ObjectId, ref: 'Deck', required: true, index: true },
  front: { type: String, required: true, trim: true, maxlength: 2000 },
  back: { type: String, required: true, trim: true, maxlength: 4000 },
  tags: [{ type: String, trim: true }],
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  state: { type: String, enum: ['new', 'learning', 'review', 'relearning'], default: 'new' },
  easeFactor: { type: Number, default: 2.5, min: 1.3, max: 3.5 },
  interval: { type: Number, default: 0 },
  repetitionCount: { type: Number, default: 0 },
  dueDate: { type: Date, default: Date.now, index: true },
  lastReviewedAt: { type: Date, default: null },
  totalReviews: { type: Number, default: 0 },
  successfulReviews: { type: Number, default: 0 },
  lapseCount: { type: Number, default: 0 }
}, { timestamps: true });
cardSchema.index({ user: 1, dueDate: 1 });

const reviewLogSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  card: { type: Schema.Types.ObjectId, ref: 'Flashcard', required: true },
  deck: { type: Schema.Types.ObjectId, ref: 'Deck', required: true },
  session: { type: Schema.Types.ObjectId, ref: 'StudySession', default: null },
  rating: { type: String, enum: ['again', 'hard', 'good', 'easy'], required: true },
  previousInterval: Number,
  nextInterval: Number,
  responseTimeMs: Number,
  reviewedAt: { type: Date, default: Date.now, index: true }
}, { timestamps: true });
reviewLogSchema.index({ user: 1, reviewedAt: -1 });

const sessionSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  startedAt: { type: Date, default: Date.now },
  completedAt: { type: Date, default: null },
  cardsSeen: { type: Number, default: 0 },
  correctCount: { type: Number, default: 0 },
  durationSeconds: { type: Number, default: 0 },
  status: { type: String, enum: ['active', 'completed'], default: 'active' }
}, { timestamps: true });

export const User = model('User', userSchema);
export const Deck = model('Deck', deckSchema);
export const Flashcard = model('Flashcard', cardSchema);
export const ReviewLog = model('ReviewLog', reviewLogSchema);
export const StudySession = model('StudySession', sessionSchema);
