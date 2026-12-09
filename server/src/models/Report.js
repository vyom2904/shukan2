import mongoose from 'mongoose';
import { normalizeVehicleNumber } from '../utils/normalize.js';

const { Schema } = mongoose;

const reportSchema = new Schema(
  {
    vehicleNumber: { type: String, required: true, index: true },
    note: { type: String, default: '', maxlength: 500 },
    reporter: { type: Schema.Types.ObjectId, ref: 'Member', required: true },
    reporterName: { type: String, default: '' },
    reporterFlat: { type: String, default: '' },
    status: { type: String, enum: ['open', 'resolved'], default: 'open', index: true },
  },
  { timestamps: true }
);

reportSchema.pre('validate', function normalizePlate(next) {
  if (this.vehicleNumber) this.vehicleNumber = normalizeVehicleNumber(this.vehicleNumber);
  next();
});

export const Report = mongoose.model('Report', reportSchema);
