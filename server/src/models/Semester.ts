import mongoose, { Schema, type InferSchemaType } from "mongoose";

const semesterSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
  },
  { timestamps: true },
);

export type SemesterDocument = InferSchemaType<typeof semesterSchema>;
export const Semester = mongoose.model("Semester", semesterSchema);
