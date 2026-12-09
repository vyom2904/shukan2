import mongoose from 'mongoose';
import { normalizeVehicleNumber } from '../utils/normalize.js';

const { Schema } = mongoose;

export const VEHICLE_TYPES = ['car', 'bike', 'scooter', 'other'];

const vehicleSchema = new Schema(
  {
    vehicleNumber: { type: String, required: true, unique: true, index: true, uppercase: true, trim: true },
    type: { type: String, enum: VEHICLE_TYPES, default: 'car', index: true },
    make: { type: String, trim: true, default: '', maxlength: 40 },
    model: { type: String, trim: true, default: '', maxlength: 60 },
    color: { type: String, trim: true, default: '', maxlength: 40, index: true },
    parkingSlot: { type: String, trim: true, uppercase: true, default: '', maxlength: 20 },
    owner: { type: Schema.Types.ObjectId, ref: 'Member', required: true, index: true },
  },
  { timestamps: true }
);

vehicleSchema.index({ make: 1, model: 1 });

vehicleSchema.pre('validate', function normalizePlate(next) {
  if (this.vehicleNumber) this.vehicleNumber = normalizeVehicleNumber(this.vehicleNumber);
  if (this.make) this.make = this.make.trim();
  if (this.model) this.model = this.model.trim();
  if (this.color) this.color = this.color.trim().toLowerCase();
  next();
});

vehicleSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    vehicleNumber: this.vehicleNumber,
    type: this.type,
    make: this.make,
    model: this.model,
    color: this.color,
    parkingSlot: this.parkingSlot,
    ownerId: this.owner?._id ? this.owner._id.toString() : String(this.owner),
  };
};

export const Vehicle = mongoose.model('Vehicle', vehicleSchema);
