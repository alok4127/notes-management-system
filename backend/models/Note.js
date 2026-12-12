const mongoose = require("mongoose");

const NoteSchema = new mongoose.Schema({
  title: { type: String, default: "", trim: true, maxlength: 120 },
  text: { type: String, default: "", maxlength: 30000 },
  tags: { type: [String], default: [] },
  pinned: { type: Boolean, default: false },
  archived: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model("Note", NoteSchema);
