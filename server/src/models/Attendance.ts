import mongoose, { Schema, type InferSchemaType } from "mongoose";

const attendanceSchema = new Schema(
  {
    subjectId: { type: Schema.Types.ObjectId, ref: "Subject", required: true },
    studentId: { type: Schema.Types.ObjectId, ref: "Student", required: true },
    date: { type: Date, required: true },
    present: { type: Boolean, required: true },
  },
  { timestamps: true },
);

attendanceSchema.index({ subjectId: 1, studentId: 1, date: 1 }, { unique: true });

export type AttendanceDocument = InferSchemaType<typeof attendanceSchema>;
export const Attendance = mongoose.model("Attendance", attendanceSchema);
