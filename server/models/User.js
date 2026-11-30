const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { BUSINESS_TYPES } = require('../utils/constants');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    businessName: { type: String, required: [true, 'Business name is required'], trim: true },
    businessType: {
      type: String,
      required: [true, 'Business type is required'],
      enum: { values: BUSINESS_TYPES, message: 'Invalid business type' },
    },
  },
  { timestamps: true }
);

// Hash the password before saving
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Used at login to compare the typed password with the saved hash
userSchema.methods.matchPassword = function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);