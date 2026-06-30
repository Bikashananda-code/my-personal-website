import mongoose from 'mongoose';

const researchFileSchema = new mongoose.Schema({
  fileName: { type: String, required: true },
  url: { type: String, required: true },
  cloudinaryId: { type: String },
  fileType: { type: String, enum: ['pdf', 'docx', 'txt', 'doc', 'xlsx'], required: true },
  size: { type: Number },
  uploadedAt: { type: Date, default: Date.now },
  tags: [String],
  category: String,
  description: String,
  downloads: { type: Number, default: 0 }
});

export default mongoose.model('ResearchFile', researchFileSchema);
