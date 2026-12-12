const mongoose = require("mongoose");
const Note = require("../models/Note");

async function createMongoStore(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  const valid = id => mongoose.isObjectIdOrHexString(id);
  return {
    list: () => Note.find().lean(),
    get: id => valid(id) ? Note.findById(id).lean() : null,
    create: fields => Note.create(fields),
    update: (id, fields) => valid(id) ? Note.findByIdAndUpdate(id, fields, { new: true, runValidators: true }).lean() : null,
    remove: id => valid(id) ? Note.findByIdAndDelete(id).lean() : null,
  };
}

module.exports = { createMongoStore };
