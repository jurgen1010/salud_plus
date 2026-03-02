import mongoose from 'mongoose';

// ─────────────────────────────────────────
// SUB-SCHEMA: cita embebida
// ─────────────────────────────────────────
const AppointmentEntrySchema = new mongoose.Schema(
  {
    appointmentId:        { type: String, required: true },
    date:                 { type: String, required: true }, // "2024-01-07" como string
    doctorName:           { type: String, required: true },
    doctorEmail:          { type: String, required: true },
    specialty:            { type: String, required: true },
    treatmentCode:        { type: String, required: true },
    treatmentDescription: { type: String, required: true },
    treatmentCost:        { type: Number, required: true },
    insuranceProvider:    { type: String, default: 'SinSeguro' },
    coveragePercentage:   { type: Number, default: 0 },
    amountPaid:           { type: Number, required: true },
  },
  { _id: false }
);

// ─────────────────────────────────────────
// SCHEMA PRINCIPAL
// ─────────────────────────────────────────
const PatientHistorySchema = new mongoose.Schema(
  {
    patientEmail:  { type: String, required: true, unique: true },
    patientName:   { type: String, required: true },
    appointments:  { type: [AppointmentEntrySchema], default: [] },
  },
  {
    timestamps: true,
    collection: 'patient_histories',
  }
);

// ─────────────────────────────────────────
// ÍNDICES
// ─────────────────────────────────────────
PatientHistorySchema.index({ 'appointments.appointmentId': 1 });
PatientHistorySchema.index({ 'appointments.specialty': 1 });

export default mongoose.model('PatientHistory', PatientHistorySchema);