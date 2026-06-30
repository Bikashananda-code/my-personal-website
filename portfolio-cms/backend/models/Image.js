import mongoose from 'mongoose';

const imageSchema = new mongoose.Schema({
  title: { type: String, required: true },
  url: { type: String, required: true },
  cloudinaryId: { type: String },
  size: { type: Number },
  uploadedAt: { type: Date, default: Date.now },
  tags: [String],
  category: String,
  description: String
});

export default mongoose.model('Image', imageSchema);
