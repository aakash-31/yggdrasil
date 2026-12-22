import mongoose from 'mongoose';

const ingestionLogSchema = new mongoose.Schema({
  timestamp: {
    type: Date,
    default: Date.now,
  },
  status: {
    type: String,
    enum: ['success', 'failure'],
    required: true,
  },
  articlesAdded: {
    type: Number,
    default: 0,
  },
  error: {
    type: String,
    default: null,
  },
  message: {
    type: String,
    default: '',
  }
});

const IngestionLog = mongoose.model('IngestionLog', ingestionLogSchema);
export default IngestionLog;
